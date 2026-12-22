import Foundation
import Network

final class LocalServer {
    private var listener: NWListener?
    private let queue = DispatchQueue(label: "com.kakashimoto14.sweldopulse.localserver", qos: .userInitiated)
    private let rootURL: URL
    private(set) var port: UInt16 = 18472
    private(set) var isRunning = false

    init(rootURL: URL) { self.rootURL = rootURL.standardizedFileURL }

    func start(preferredPort: UInt16 = 18472, completion: @escaping (URL?) -> Void) {
        stop()
        tryStart(port: preferredPort, allowFallback: true, completion: completion)
    }

    private func tryStart(port: UInt16, allowFallback: Bool, completion: @escaping (URL?) -> Void) {
        let params = NWParameters.tcp
        params.allowLocalEndpointReuse = true
        params.requiredInterfaceType = .loopback
        if let tcp = params.defaultProtocolStack.transportProtocol as? NWProtocolTCP.Options { tcp.noDelay = true }
        let nwPort = NWEndpoint.Port(rawValue: port) ?? .any
        guard let l = try? NWListener(using: params, on: nwPort) else {
            if allowFallback && port != 0 { tryStart(port: 0, allowFallback: false, completion: completion) }
            else { DispatchQueue.main.async { completion(nil) } }
            return
        }
        var done = false
        l.stateUpdateHandler = { [weak self] state in
            guard let self = self else { return }
            switch state {
            case .ready:
                self.isRunning = true
                if !done {
                    done = true
                    self.port = l.port?.rawValue ?? port
                    let url = URL(string: "http://127.0.0.1:\(self.port)/index.html")
                    DispatchQueue.main.async { completion(url) }
                }
            case .failed, .cancelled:
                self.isRunning = false
                if !done {
                    done = true; l.cancel()
                    if allowFallback && port != 0 { self.tryStart(port: 0, allowFallback: false, completion: completion) }
                    else { DispatchQueue.main.async { completion(nil) } }
                }
            default: break
            }
        }
        l.newConnectionHandler = { [weak self] conn in self?.handle(connection: conn) }
        self.listener = l
        l.start(queue: queue)
    }

    func stop() { isRunning = false; listener?.cancel(); listener = nil }

    private func handle(connection: NWConnection) {
        connection.start(queue: queue)
        connection.receive(minimumIncompleteLength: 1, maximumLength: 16384) { [weak self] data, _, _, _ in
            guard let self = self, let data = data, !data.isEmpty else { connection.cancel(); return }
            let raw = String(decoding: data, as: UTF8.self)
            let line = raw.split(separator: "\r\n", maxSplits: 1).first ?? raw.split(separator: "\n", maxSplits: 1).first ?? ""
            let parts = line.split(separator: " ")
            let method = parts.count >= 1 ? String(parts[0]).uppercased() : "GET"
            var path = parts.count >= 2 ? String(parts[1]) : "/index.html"
            if let q = path.firstIndex(of: "?") { path = String(path[..<q]) }
            path = path.removingPercentEncoding ?? path
            if path.isEmpty || path == "/" { path = "/index.html" }
            let rel = path.hasPrefix("/") ? String(path.dropFirst()) : path
            let file = self.rootURL.appendingPathComponent(rel).standardizedFileURL
            let base = self.rootURL.path.hasSuffix("/") ? self.rootURL.path : self.rootURL.path + "/"
            guard (method == "GET" || method == "HEAD"), file.path.hasPrefix(base), let body = try? Data(contentsOf: file) else {
                let res = "HTTP/1.1 404 Not Found\r\nContent-Length: 9\r\nConnection: close\r\n\r\nNot Found"
                connection.send(content: Data(res.utf8), completion: .contentProcessed { _ in connection.cancel() })
                return
            }
            let mime = Self.mimeType(for: file.pathExtension.lowercased())
            let hdr = "HTTP/1.1 200 OK\r\nContent-Type: \(mime)\r\nContent-Length: \(body.count)\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n"
            var payload = Data(hdr.utf8)
            if method == "GET" { payload.append(body) }
            connection.send(content: payload, completion: .contentProcessed { _ in connection.cancel() })
        }
    }

    private static func mimeType(for ext: String) -> String {
        switch ext {
        case "html", "htm": return "text/html; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "js": return "application/javascript; charset=utf-8"
        case "json": return "application/json; charset=utf-8"
        case "svg": return "image/svg+xml"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "woff2": return "font/woff2"
        default: return "application/octet-stream"
        }
    }
}
