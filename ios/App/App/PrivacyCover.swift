import UIKit

/// Covers the app the moment it leaves the foreground, so the app switcher
/// never shows amounts. Always on (lock on or off). Screenshots stay allowed.
final class PrivacyCover {
    static let shared = PrivacyCover()
    private let coverTag = 0x564D43 // "VMC"
    private var started = false

    func start() {
        guard !started else { return }
        started = true
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(show(_:)), name: UIScene.willDeactivateNotification, object: nil)
        center.addObserver(self, selector: #selector(hide(_:)), name: UIScene.didActivateNotification, object: nil)
    }

    @objc private func show(_ note: Notification) {
        guard let scene = note.object as? UIWindowScene else { return }
        for window in scene.windows where window.viewWithTag(coverTag) == nil {
            let cover = UIView(frame: window.bounds)
            cover.tag = coverTag
            cover.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            cover.backgroundColor = .systemBackground
            cover.isUserInteractionEnabled = false
            if let logo = UIImage(named: "Splash") {
                let image = UIImageView(image: logo)
                image.contentMode = .scaleAspectFit
                image.frame = cover.bounds
                image.autoresizingMask = [.flexibleWidth, .flexibleHeight]
                cover.addSubview(image)
            }
            window.addSubview(cover)
        }
    }

    @objc private func hide(_ note: Notification) {
        guard let scene = note.object as? UIWindowScene else { return }
        for window in scene.windows {
            window.viewWithTag(coverTag)?.removeFromSuperview()
        }
    }
}
