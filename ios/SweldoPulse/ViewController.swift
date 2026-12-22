import UIKit
import WebKit
import LocalAuthentication
import UserNotifications
import Network

final class ViewController: UIViewController, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    private var webView: WKWebView!
    private var server: LocalServer?
    private var darkStatusBar = true
    private var pendingTab: String?
    private var isPageLoaded = false
    private var notifGranted = false
    private var bioContext: LAContext?
    private let pathMonitor = NWPathMonitor()
    private var onWifi = true

    override var preferredStatusBarStyle: UIStatusBarStyle { darkStatusBar ? .lightContent : .darkContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 11/255, green: 13/255, blue: 18/255, alpha: 1)
        startNetworkMonitor()
        refreshNotifStatus()

        let cc = WKUserContentController()
        cc.add(self, name: "ios")
        cc.addUserScript(WKUserScript(source: Self.bridgeScript(
            versionCode: Int(Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "0") ?? 0,
            bioAvailable: Self.canEval(.deviceOwnerAuthenticationWithBiometrics),
            devAuthAvailable: Self.canEval(.deviceOwnerAuthentication),
            autoBackupJson: Self.readAutoBackupSync()
        ), injectionTime: .atDocumentStart, forMainFrameOnly: true))

        let cfg = WKWebViewConfiguration()
        cfg.userContentController = cc
        cfg.allowsInlineMediaPlayback = true
        cfg.preferences.javaScriptCanOpenWindowsAutomatically = false

        let wv = WKWebView(frame: .zero, configuration: cfg)
        wv.translatesAutoresizingMaskIntoConstraints = false
        wv.isOpaque = false
        wv.backgroundColor = view.backgroundColor
        wv.scrollView.backgroundColor = view.backgroundColor
        wv.scrollView.contentInsetAdjustmentBehavior = .never
        wv.navigationDelegate = self
        wv.uiDelegate = self
        view.addSubview(wv)
        NSLayoutConstraint.activate([
            wv.topAnchor.constraint(equalTo: view.topAnchor),
            wv.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            wv.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            wv.trailingAnchor.constraint(equalTo: view.trailingAnchor)
        ])
        self.webView = wv

        if let webDir = Bundle.main.resourceURL?.appendingPathComponent("WebAssets") {
            let srv = LocalServer(rootURL: webDir)
            self.server = srv
            srv.start(preferredPort: 18472) { [weak self] url in
                guard let self = self, let url = url else { return }
                self.webView.load(URLRequest(url: url))
            }
        }
        NotificationCenter.default.addObserver(self, selector: #selector(onForeground), name: UIApplication.willEnterForegroundNotification, object: nil)
    }

    @objc private func onForeground() {
        refreshNotifStatus()
        if let srv = server, !srv.isRunning {
            srv.start(preferredPort: srv.port) { _ in }
        }
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
        server?.stop()
        pathMonitor.cancel()
        webView?.configuration.userContentController.removeScriptMessageHandler(forName: "ios")
    }

    func routeDeepTab(_ tab: String) {
        if isPageLoaded {
            if tab == "log-shift" { evalJS("window.onReminderTap&&onReminderTap()") }
            else { evalJS("window.onShortcutTab&&onShortcutTab(\(Self.jsQuote(tab)))") }
        } else { pendingTab = tab }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        isPageLoaded = true
        syncFlagsToJS()
        if let tab = pendingTab {
            pendingTab = nil
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { [weak self] in self?.routeDeepTab(tab) }
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.allow); return }
        if url.host == "127.0.0.1" || url.host == "localhost" || url.scheme == "about" { decisionHandler(.allow); return }
        if let s = url.scheme?.lowercased(), (s == "https" || s == "http") { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url, let s = url.scheme?.lowercased(), (s == "https" || s == "http") {
            UIApplication.shared.open(url)
        }
        return nil
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "ios", let b = message.body as? [String: Any], let act = b["action"] as? String else { return }
        switch act {
        case "setSystemBars":
            if let hex = b["bgHex"] as? String, let c = Self.parseHex(hex) {
                view.backgroundColor = c; webView.backgroundColor = c; webView.scrollView.backgroundColor = c
            }
            darkStatusBar = (b["dark"] as? Bool) ?? true
            setNeedsStatusBarAppearanceUpdate()
        case "haptic":
            UIImpactFeedbackGenerator(style: ((b["ms"] as? Int) ?? 10) >= 40 ? .medium : .light).impactOccurred()
        case "openUrl":
            if let raw = b["url"] as? String, let u = URL(string: raw), let s = u.scheme?.lowercased(), (s == "https" || s == "http") { UIApplication.shared.open(u) }
        case "shareText":
            if let t = b["text"] as? String, !t.isEmpty { presentShare([t]) }
        case "shareFile":
            let name = ((b["name"] as? String) ?? "SweldoPulse-export.txt").replacingOccurrences(of: "[^a-zA-Z0-9._-]", with: "_", options: .regularExpression)
            let tmp = FileManager.default.temporaryDirectory.appendingPathComponent(name.isEmpty ? "SweldoPulse-export.txt" : name)
            if let _ = try? Data(((b["content"] as? String) ?? "").utf8).write(to: tmp, options: .atomic) { presentShare([tmp]) }
        case "saveImage":
            if let d = b["dataUrl"] as? String, let idx = d.firstIndex(of: ","),
               let raw = Data(base64Encoded: String(d[d.index(after: idx)...]), options: .ignoreUnknownCharacters),
               let img = UIImage(data: raw) { UIImageWriteToSavedPhotosAlbum(img, nil, nil, nil) }
        case "printPage":
            let pc = UIPrintInteractionController.shared
            let info = UIPrintInfo(dictionary: nil)
            info.jobName = (b["jobName"] as? String) ?? "SweldoPulse Statement"
            pc.printInfo = info; pc.printFormatter = webView.viewPrintFormatter(); pc.present(animated: true)
        case "fpAuth":
            auth(.deviceOwnerAuthenticationWithBiometrics, reason: "Unlock SweldoPulse", cb: "onFingerprint")
        case "fpCancel":
            bioContext?.invalidate(); bioContext = nil
        case "requestDeviceAuth":
            auth(.deviceOwnerAuthentication, reason: (b["desc"] as? String) ?? "Confirm screen lock", cb: "onDeviceAuth")
        case "saveAutoBackup":
            if let j = b["json"] as? String, j.count >= 10 { Self.writeAutoBackupSync(j); evalJS("window.__iosAutoBackup=\(Self.jsQuote(j));") }
        case "deleteAutoBackup":
            Self.deleteAutoBackupSync(); evalJS("window.__iosAutoBackup='';")
        case "requestNotifPermission":
            UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { [weak self] ok, _ in
                DispatchQueue.main.async { self?.notifGranted = ok; self?.syncFlagsToJS(); self?.evalJS("window.onNotifPermission&&onNotifPermission(\(ok ? "true" : "false"))") }
            }
        case "notify":
            postNotif(id: "sp_\(Int(Date().timeIntervalSince1970))", title: (b["title"] as? String) ?? "SweldoPulse", body: (b["body"] as? String) ?? "", tab: "log-shift")
        case "sendTestNotification":
            postNotif(id: "sp_test", title: "SweldoPulse alerts active", body: "Shift reminders, due alerts, and planned-shift nudges are ready on iOS.", tab: "budget-dues")
        case "scheduleReminder":
            scheduleDaily(enabled: (b["enabled"] as? Bool) ?? false, hour: (b["hour"] as? Int) ?? 22, min: (b["min"] as? Int) ?? 0)
        case "scheduleDueItems":
            scheduleDues(enabled: (b["enabled"] as? Bool) ?? false, hour: (b["hour"] as? Int) ?? 9, min: (b["min"] as? Int) ?? 0, json: (b["itemsJson"] as? String) ?? "[]")
        case "schedulePlannedList":
            schedulePlans(enabled: (b["enabled"] as? Bool) ?? false, json: (b["shiftsJson"] as? String) ?? "[]")
        default: break
        }
    }

    private func presentShare(_ items: [Any]) {
        let ac = UIActivityViewController(activityItems: items, applicationActivities: nil)
        if let pop = ac.popoverPresentationController {
            pop.sourceView = view; pop.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 60, width: 1, height: 1); pop.permittedArrowDirections = []
        }
        present(ac, animated: true)
    }

    private func auth(_ policy: LAPolicy, reason: String, cb: String) {
        bioContext?.invalidate()
        let ctx = LAContext(); ctx.localizedFallbackTitle = "Use PIN"; bioContext = ctx
        var err: NSError?
        guard ctx.canEvaluatePolicy(policy, error: &err) else { evalJS("window.\(cb)&&\(cb)(false)"); return }
        ctx.evaluatePolicy(policy, localizedReason: reason) { [weak self] ok, _ in
            DispatchQueue.main.async { self?.bioContext = nil; self?.evalJS("window.\(cb)&&\(cb)(\(ok ? "true" : "false"))") }
        }
    }

    private func postNotif(id: String, title: String, body: String, tab: String) {
        let c = UNMutableNotificationContent(); c.title = title; c.body = body; c.sound = .default; c.userInfo = ["tab": tab]
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: id, content: c, trigger: UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)))
    }

    private func scheduleDaily(enabled: Bool, hour: Int, min: Int) {
        let ctr = UNUserNotificationCenter.current()
        ctr.removePendingNotificationRequests(withIdentifiers: ["sp_daily_shift"])
        guard enabled else { return }
        var dc = DateComponents(); dc.hour = max(0, Swift.min(23, hour)); dc.minute = max(0, Swift.min(59, min))
        let c = UNMutableNotificationContent(); c.title = "SweldoPulse — log your shift"; c.body = "Finished your duty? Tap to log your hours."; c.sound = .default; c.userInfo = ["tab": "log-shift"]
        ctr.add(UNNotificationRequest(identifier: "sp_daily_shift", content: c, trigger: UNCalendarNotificationTrigger(dateMatching: dc, repeats: true)))
    }

    private func scheduleDues(enabled: Bool, hour: Int, min: Int, json: String) {
        let ctr = UNUserNotificationCenter.current()
        ctr.getPendingNotificationRequests { reqs in
            let ids = reqs.map(\.identifier).filter { $0.hasPrefix("sp_due_") }
            if !ids.isEmpty { ctr.removePendingNotificationRequests(withIdentifiers: ids) }
            guard enabled, let data = json.data(using: .utf8), let arr = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else { return }
            let fmt = DateFormatter(); fmt.dateFormat = "yyyy-MM-dd"; fmt.locale = Locale(identifier: "en_US_POSIX")
            let cal = Calendar.current
            for (i, item) in arr.prefix(15).enumerated() {
                guard let ds = item["dueDate"] as? String, let d = fmt.date(from: ds) else { continue }
                var dc = cal.dateComponents([.year, .month, .day], from: d); dc.hour = max(0, Swift.min(23, hour)); dc.minute = max(0, Swift.min(59, min))
                guard let fire = cal.date(from: dc), fire > Date() else { continue }
                let c = UNMutableNotificationContent(); c.title = "\((item["name"] as? String) ?? "Due item") — Due today"
                c.body = String(format: "₱%.2f due today. Tap to review.", (item["amount"] as? Double) ?? 0); c.sound = .default; c.userInfo = ["tab": "budget-dues"]
                ctr.add(UNNotificationRequest(identifier: "sp_due_\(i)", content: c, trigger: UNCalendarNotificationTrigger(dateMatching: dc, repeats: false)))
            }
        }
    }

    private func schedulePlans(enabled: Bool, json: String) {
        let ctr = UNUserNotificationCenter.current()
        ctr.getPendingNotificationRequests { reqs in
            let ids = reqs.map(\.identifier).filter { $0.hasPrefix("sp_plan_") }
            if !ids.isEmpty { ctr.removePendingNotificationRequests(withIdentifiers: ids) }
            guard enabled, let data = json.data(using: .utf8), let arr = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else { return }
            let now = Date().timeIntervalSince1970 * 1000.0
            for (i, item) in arr.prefix(20).enumerated() {
                let sec = (((item["triggerAtMs"] as? Double) ?? 0) - now) / 1000.0
                guard sec > 10 else { continue }
                let c = UNMutableNotificationContent(); c.title = (item["title"] as? String) ?? "Upcoming shift soon"
                c.body = (item["body"] as? String) ?? "Starts in 1 hour."; c.sound = .default; c.userInfo = ["tab": "shifts"]
                ctr.add(UNNotificationRequest(identifier: "sp_plan_\(i)", content: c, trigger: UNTimeIntervalNotificationTrigger(timeInterval: sec, repeats: false)))
            }
        }
    }

    private func startNetworkMonitor() {
        pathMonitor.pathUpdateHandler = { [weak self] p in
            let w = p.usesInterfaceType(.wifi) || p.usesInterfaceType(.wiredEthernet) || !p.isExpensive
            DispatchQueue.main.async { self?.onWifi = w; self?.syncFlagsToJS() }
        }
        pathMonitor.start(queue: DispatchQueue.global(qos: .utility))
    }

    private func refreshNotifStatus() {
        UNUserNotificationCenter.current().getNotificationSettings { [weak self] s in
            DispatchQueue.main.async { self?.notifGranted = (s.authorizationStatus == .authorized || s.authorizationStatus == .provisional); self?.syncFlagsToJS() }
        }
    }

    private func syncFlagsToJS() { evalJS("window.__iosNotifGranted=\(notifGranted ? "true" : "false");window.__iosOnWifi=\(onWifi ? "true" : "false");") }
    private func evalJS(_ code: String) { DispatchQueue.main.async { [weak self] in self?.webView?.evaluateJavaScript(code) } }
    private static func canEval(_ p: LAPolicy) -> Bool { var e: NSError?; return LAContext().canEvaluatePolicy(p, error: &e) }
    private static func autoBkURL() -> URL? { FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first?.appendingPathComponent("SweldoPulse-auto-backup.json") }
    private static func readAutoBackupSync() -> String { guard let u = autoBkURL(), let d = try? Data(contentsOf: u) else { return "" }; return String(data: d, encoding: .utf8) ?? "" }
    private static func writeAutoBackupSync(_ s: String) { if let u = autoBkURL() { try? Data(s.utf8).write(to: u, options: .atomic) } }
    private static func deleteAutoBackupSync() { if let u = autoBkURL() { try? FileManager.default.removeItem(at: u) } }
    private static func parseHex(_ hex: String) -> UIColor? {
        let c = hex.trimmingCharacters(in: .whitespacesAndNewlines).replacingOccurrences(of: "#", with: "")
        guard c.count == 6, let v = UInt32(c, radix: 16) else { return nil }
        return UIColor(red: CGFloat((v >> 16) & 255)/255, green: CGFloat((v >> 8) & 255)/255, blue: CGFloat(v & 255)/255, alpha: 1)
    }
    private static func jsQuote(_ s: String) -> String {
        guard let d = try? JSONSerialization.data(withJSONObject: [s]), let str = String(data: d, encoding: .utf8), str.count >= 2 else { return "\"\"" }
        return String(str.dropFirst().dropLast())
    }

    private static func bridgeScript(versionCode: Int, bioAvailable: Bool, devAuthAvailable: Bool, autoBackupJson: String) -> String {
        """
        (function(){
          window.isIOSApp=true;window.__iosNotifGranted=false;window.__iosOnWifi=true;window.__iosAutoBackup=\(jsQuote(autoBackupJson));
          var t0=Date.now();
          function post(a,p){try{window.webkit.messageHandlers.ios.postMessage(Object.assign({action:a},p||{}));return true;}catch(e){return false;}}
          var b={
            platform:'ios',getVersionCode:function(){return \(versionCode);},getElapsedMs:function(){return Math.max(1,Date.now()-t0);},
            isLowRamDevice:function(){return false;},isOnWifi:function(){return !!window.__iosOnWifi;},
            setSystemBars:function(h,d){post('setSystemBars',{bgHex:h,dark:!!d});},
            haptic:function(ms){post('haptic',{ms:ms||10});},
            openUrl:function(u){return post('openUrl',{url:String(u||'')});},
            shareText:function(t,x){return post('shareText',{title:String(t||''),text:String(x||'')});},
            shareFile:function(n,c,m){return post('shareFile',{name:String(n||''),content:String(c||''),mime:String(m||'')});},
            saveImage:function(d,n){return post('saveImage',{dataUrl:String(d||''),name:String(n||'')});},
            printPage:function(j){return post('printPage',{jobName:String(j||'SweldoPulse')});},
            fpAvailable:function(){return \(bioAvailable ? "true" : "false");},fpAuth:function(){post('fpAuth');},fpCancel:function(){post('fpCancel');},
            deviceAuthAvailable:function(){return \(devAuthAvailable ? "true" : "false");},
            requestDeviceAuth:function(t,d){return post('requestDeviceAuth',{title:String(t||''),desc:String(d||'')});},
            setSecure:function(){},setWidgetPinLocked:function(){},
            hasNotifPermission:function(){return !!window.__iosNotifGranted;},requestNotifPermission:function(){post('requestNotifPermission');},
            notify:function(t,x){post('notify',{title:String(t||''),body:String(x||'')});},sendTestNotification:function(){post('sendTestNotification');},
            scheduleReminder:function(e,h,m){post('scheduleReminder',{enabled:!!e,hour:h|0,min:m|0});},
            scheduleDueItems:function(e,h,m,j){post('scheduleDueItems',{enabled:!!e,hour:h|0,min:m|0,itemsJson:String(j||'[]')});},
            schedulePlannedList:function(e,j){post('schedulePlannedList',{enabled:!!e,shiftsJson:String(j||'[]')});},
            saveAutoBackup:function(j){window.__iosAutoBackup=String(j||'');return post('saveAutoBackup',{json:window.__iosAutoBackup});},
            readAutoBackup:function(){return window.__iosAutoBackup||'';},
            deleteAutoBackup:function(){window.__iosAutoBackup='';return post('deleteAutoBackup');},
            hasLegacyPlainBackup:function(){return false;},deletePublicBackup:function(){return false;}
          };
          window.iOSBridge=b;window.AndroidBridge=b;
        })();
        """
    }
}
