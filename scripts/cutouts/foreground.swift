/**
 * File:        scripts/cutouts/foreground.swift
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-30
 * Version:     v1.0
 * Description: Lifts the subject out of each photo with macOS Vision (on this Mac, nothing is
 *              uploaded) and writes a full-size transparent PNG. Called by build.mjs:
 *              swift foreground.swift <out dir> <photo> [<photo> …]
 */
import Foundation
import Vision
import CoreImage
import ImageIO
let a = CommandLine.arguments, out = a[1], ctx = CIContext()
for p in a.dropFirst(2) {
  autoreleasepool {
    let u = URL(fileURLWithPath: p), n = u.deletingPathExtension().lastPathComponent
    do {
      guard let ci = CIImage(contentsOf: u, options: [.applyOrientationProperty: true]) else { print("\(n) unreadable"); return }
      let h = VNImageRequestHandler(ciImage: ci), r = VNGenerateForegroundInstanceMaskRequest()
      try h.perform([r])
      guard let o = r.results?.first else { print("\(n) nothing"); return }
      let b = try o.generateMaskedImage(ofInstances: o.allInstances, from: h, croppedToInstancesExtent: false)
      let im = CIImage(cvPixelBuffer: b)
      try ctx.writePNGRepresentation(of: im, to: URL(fileURLWithPath: "\(out)/\(n).png"), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
      print("\(n) \(Int(ci.extent.width))x\(Int(ci.extent.height)) instances=\(o.allInstances.count)")
    } catch { print("\(n) error \(error)") }
  }
}
