import UIKit
import UserNotifications

@main
class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    var window: UIWindow?
    var rootVC: ViewController?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        let vc = ViewController()
        self.rootVC = vc
        let win = UIWindow(frame: UIScreen.main.bounds)
        win.backgroundColor = UIColor(red: 11/255, green: 13/255, blue: 18/255, alpha: 1)
        win.rootViewController = vc
        win.makeKeyAndVisible()
        self.window = win
        application.shortcutItems = [
            UIApplicationShortcutItem(type: "log-shift", localizedTitle: "Log shift", localizedSubtitle: "Record hours", icon: UIApplicationShortcutIcon(systemImageName: "plus.circle.fill")),
            UIApplicationShortcutItem(type: "deductions", localizedTitle: "Payslip", localizedSubtitle: "View take-home pay", icon: UIApplicationShortcutIcon(systemImageName: "doc.text.fill")),
            UIApplicationShortcutItem(type: "insights", localizedTitle: "Insights", localizedSubtitle: "Yearly summary", icon: UIApplicationShortcutIcon(systemImageName: "chart.bar.fill"))
        ]
        if let shortcut = launchOptions?[.shortcutItem] as? UIApplicationShortcutItem {
            rootVC?.routeDeepTab(shortcut.type)
        }
        return true
    }

    func application(_ application: UIApplication, performActionFor shortcutItem: UIApplicationShortcutItem, completionHandler: @escaping (Bool) -> Void) {
        rootVC?.routeDeepTab(shortcutItem.type)
        completionHandler(true)
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .sound])
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler completionHandler: @escaping () -> Void) {
        if let tab = response.notification.request.content.userInfo["tab"] as? String, !tab.isEmpty {
            rootVC?.routeDeepTab(tab)
        }
        completionHandler()
    }
}
