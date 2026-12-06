import Foundation
import CryptoKit
@main struct Runner {
 static func main() throws {
    let first=PlatformProbe.timeSample()
    Thread.sleep(forTimeInterval:0.03)
    let second=PlatformProbe.timeSample()
    try require(first["domain"] as? String == second["domain"] as? String,"domain")
    try require((second["elapsedMs"] as? Int64 ?? -1) >= (first["elapsedMs"] as? Int64 ?? 0)+20,"continuous")
    try require(second["status"] as? String == "untrusted-no-utc-evidence","no-utc")
    let data=try Data(contentsOf:URL(fileURLWithPath:CommandLine.arguments[1]))
    guard let rows=try JSONSerialization.jsonObject(with:data) as? [[String:String]] else {throw ProofError.failed("vectors")}
    try require(rows.count==8,"vector-count")
    for row in rows {
      guard let key=Data(base64Encoded:row["key"] ?? ""),let msg=Data(base64Encoded:row["message"] ?? ""),let sig=Data(base64Encoded:row["signature"] ?? "") else {throw ProofError.failed("vector-data")}
      let publicKey=try Curve25519.Signing.PublicKey(rawRepresentation:key)
      try require(publicKey.isValidSignature(sig,for:msg),"signature-parity")
      let digest=SHA256.hash(data:msg).map{String(format:"%02x",$0)}.joined()
      try require(digest==row["sha256"],"sha-parity")
    }
    let storage=try PlatformProbe.storage()
    let out=try JSONSerialization.data(withJSONObject:storage,options:[.sortedKeys])
    print("ARCH06_NATIVE SQLite "+String(decoding:out,as:UTF8.self)+"; CryptoKit 8/8 signatures+SHA; ContinuousClock process-local only")
 }
}
