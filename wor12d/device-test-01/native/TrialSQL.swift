import Foundation
import SQLite3
enum ProofError:Error{case failed(String)}
func require(_ condition:Bool,_ reason:String)throws{if !condition{throw ProofError.failed(reason)}}
enum TrialSQL {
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

}
