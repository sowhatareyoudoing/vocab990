import Foundation
import SQLite3
import CryptoKit

// Synthetic primitive probe, not the production journal or trusted UTC authority.
enum ProofError: Error { case failed(String) }
func require(_ condition: Bool, _ reason: String) throws {
    if !condition { throw ProofError.failed(reason) }
}
@available(iOS 16.0, *)
enum PlatformProbe {
    static let clock = ContinuousClock()
    static let origin = clock.now
    static let domain = UUID().uuidString
    static func timeSample() -> [String: Any] {
        let parts = origin.duration(to: clock.now).components
        return ["domain": domain, "elapsedMs": parts.seconds * 1000 + parts.attoseconds / 1_000_000_000_000_000,
                "status": "untrusted-no-utc-evidence"]
    }
    static func open(_ url: URL) throws -> OpaquePointer {
        var db: OpaquePointer?
        let rc = sqlite3_open_v2(url.path, &db, SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX, nil)
        guard rc == SQLITE_OK, let db = db else {
            if let db = db { sqlite3_close(db) }
            throw ProofError.failed("sqlite-open")
        }
        return db
    }
    static func exec(_ db: OpaquePointer, _ sql: String) throws {
        let rc = sqlite3_exec(db, sql, nil, nil, nil)
        try require(rc == SQLITE_OK, "sqlite-exec")
    }
    static func scalar(_ db: OpaquePointer, _ sql: String) throws -> String {
        var stmt: OpaquePointer?
        let rc = sqlite3_prepare_v2(db, sql, -1, &stmt, nil)
        defer { sqlite3_finalize(stmt) }
        guard rc == SQLITE_OK, sqlite3_step(stmt) == SQLITE_ROW, let value = sqlite3_column_text(stmt, 0) else {
            throw ProofError.failed("sqlite-query")
        }
        return String(cString: value)
    }
    static func storage() throws -> [String: Any] {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("wor12d-arch06-"+UUID().uuidString)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: false)
        defer { try? FileManager.default.removeItem(at: dir) }
        let source = dir.appendingPathComponent("source.sqlite"), target = dir.appendingPathComponent("backup.sqlite")
        let db = try open(source)
        defer { sqlite3_close(db) }
        try exec(db, "PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE state(id INTEGER PRIMARY KEY, revision INTEGER NOT NULL); CREATE TABLE audit(id TEXT PRIMARY KEY, rev INTEGER NOT NULL); INSERT INTO state VALUES(1,0);")
        try require(try scalar(db,"PRAGMA journal_mode") == "wal", "wal")
        try require(try scalar(db,"PRAGMA synchronous") == "2", "full")
        try exec(db, "BEGIN IMMEDIATE; UPDATE state SET revision=1 WHERE id=1 AND revision=0;")
        try require(sqlite3_changes(db)==1,"cas")
        try exec(db,"INSERT INTO audit VALUES('synthetic-command',1); COMMIT;")
        // Ordinary failed duplicate transaction must not change persisted state.
        try exec(db,"BEGIN IMMEDIATE; UPDATE state SET revision=2 WHERE id=1 AND revision=1;")
        let duplicate = sqlite3_exec(db,"INSERT INTO audit VALUES('synthetic-command',2);",nil,nil,nil)
        try require(duplicate == SQLITE_CONSTRAINT,"unique")
        try exec(db,"ROLLBACK;")
        try require(try scalar(db,"SELECT revision FROM state WHERE id=1")=="1","rollback-state")
        try require(try scalar(db,"SELECT count(*) FROM audit")=="1","rollback-audit")
        let copy = try open(target)
        defer { sqlite3_close(copy) }
        guard let backup = sqlite3_backup_init(copy,"main",db,"main") else { throw ProofError.failed("backup-init") }
        let step = sqlite3_backup_step(backup,-1), finish = sqlite3_backup_finish(backup)
        try require(step == SQLITE_DONE && finish == SQLITE_OK,"backup")
        try require(try scalar(copy,"SELECT revision FROM state WHERE id=1")=="1","backup-state")
        try require(try scalar(copy,"SELECT count(*) FROM audit")=="1","backup-audit")
        let reopened = try open(source)
        defer { sqlite3_close(reopened) }
        try require(try scalar(reopened,"SELECT revision FROM state WHERE id=1")=="1","reopen")
        return ["wal":true,"full":true,"cas":true,"duplicateRollback":true,"backup":true,"reopen":true,"sqliteVersion":String(cString:sqlite3_libversion())]
    }
}
