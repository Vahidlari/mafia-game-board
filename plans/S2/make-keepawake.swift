// Makes assets/keepawake.mp4: about 1 s of 64x64 black H.264 frames, no audio track.
// Run: swift plans/S2/make-keepawake.swift assets/keepawake.mp4
import AVFoundation
import CoreVideo
import Foundation

let out = URL(fileURLWithPath: CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "assets/keepawake.mp4")
try? FileManager.default.removeItem(at: out)
let size = 64
let fps: Int32 = 10
let frames = 10
let writer = try AVAssetWriter(outputURL: out, fileType: .mp4)
let settings: [String: Any] = [
  AVVideoCodecKey: AVVideoCodecType.h264,
  AVVideoWidthKey: size,
  AVVideoHeightKey: size,
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 20_000, AVVideoMaxKeyFrameIntervalKey: 10],
]
let input = AVAssetWriterInput(mediaType: .video, outputSettings: settings)
let adaptor = AVAssetWriterInputPixelBufferAdaptor(
  assetWriterInput: input,
  sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
                                kCVPixelBufferWidthKey as String: size, kCVPixelBufferHeightKey as String: size])
writer.add(input)
writer.startWriting()
writer.startSession(atSourceTime: .zero)
for i in 0..<frames {
  var buffer: CVPixelBuffer?
  CVPixelBufferCreate(nil, size, size, kCVPixelFormatType_32BGRA, nil, &buffer)
  guard let px = buffer else { fatalError("no pixel buffer") }
  CVPixelBufferLockBaseAddress(px, [])
  if let base = CVPixelBufferGetBaseAddress(px) { memset(base, 0, CVPixelBufferGetBytesPerRow(px) * size) }
  CVPixelBufferUnlockBaseAddress(px, [])
  while !input.isReadyForMoreMediaData { Thread.sleep(forTimeInterval: 0.01) }
  adaptor.append(px, withPresentationTime: CMTime(value: Int64(i), timescale: fps))
}
input.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
print(writer.status == .completed ? "ok \(out.path)" : "failed: \(String(describing: writer.error))")
