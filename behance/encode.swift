/**
 * File:        behance/encode.swift
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-30
 * Version:     v1.0
 * Description: Joins numbered JPEGs into an H.264 MP4 with macOS's own encoder (no ffmpeg needed).
 *              encode <folder> <fps> <out.mp4>
 */
import AVFoundation
import CoreImage

let a = CommandLine.arguments
guard a.count == 4, let fps = Int32(a[2]) else { fatalError("encode <folder> <fps> <out.mp4>") }
let dir = URL(fileURLWithPath: a[1]), out = URL(fileURLWithPath: a[3])
let files = try FileManager.default.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil).filter { $0.pathExtension == "jpg" }.sorted { $0.lastPathComponent < $1.lastPathComponent }
guard let first = files.first, let probe = CIImage(contentsOf: first) else { fatalError("no pictures in \(dir.path)") }
let w = Int(probe.extent.width), h = Int(probe.extent.height)
try? FileManager.default.removeItem(at: out)
let writer = try AVAssetWriter(outputURL: out, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: w, AVVideoHeightKey: h,
  AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2],
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 14_000_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoMaxKeyFrameIntervalKey: Int(fps) * 2],
])
input.expectsMediaDataInRealTime = false
let pool = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: w, kCVPixelBufferHeightKey as String: h])
writer.add(input)
guard writer.startWriting() else { fatalError("\(String(describing: writer.error))") }
writer.startSession(atSourceTime: .zero)
let ci = CIContext(), space = CGColorSpace(name: CGColorSpace.sRGB)!   // keep the page's own colour numbers: browsers show them as they are
for (i, f) in files.enumerated() {
  try autoreleasepool {
    while !input.isReadyForMoreMediaData { usleep(2000) }
    guard let img = CIImage(contentsOf: f) else { throw NSError(domain: f.path, code: 1) }
    var buf: CVPixelBuffer?
    CVPixelBufferPoolCreatePixelBuffer(nil, pool.pixelBufferPool!, &buf)
    ci.render(img, to: buf!, bounds: img.extent, colorSpace: space)
    guard pool.append(buf!, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: fps)) else { fatalError("\(String(describing: writer.error))") }
  }
}
input.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
guard writer.status == .completed else { fatalError("\(String(describing: writer.error))") }
print("\(out.lastPathComponent) \(w)×\(h) \(files.count) frames, \(Double(files.count) / Double(fps)) s")
