import Foundation
import SQLite3

// Gate 1 only. Fixed synthetic partition, no user UTC, FSRS, reward or format502 writes.
enum AlphaStore {
    static let partition = "alpha01a-synthetic-v1"
    static let queue = DispatchQueue(label: "wor12d.alpha01a.store")
    static let cards = [
        ("orbit", ["궤도", "표면"], 0),
        ("harbor", ["구름", "항구"], 1),
        ("seed", ["씨앗", "바위"], 0)
    ]
    static let transient = unsafeBitCast(-1, to: sqlite3_destructor_type.self)
    static func parent() throws -> URL {
        try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
    }
    static func location() throws -> URL { try parent().appendingPathComponent(partition, isDirectory: true) }
    static func exists() throws -> Bool {
        // Directory enumeration failures propagate, never become "fresh".
        try FileManager.default.contentsOfDirectory(atPath: parent().path).contains(partition)
    }
    static func open(_ url: URL, create: Bool = false) throws -> OpaquePointer {
        var db: OpaquePointer?
        let flags = SQLITE_OPEN_READWRITE | SQLITE_OPEN_FULLMUTEX | (create ? SQLITE_OPEN_CREATE : 0)
        guard sqlite3_open_v2(url.path, &db, flags, nil) == SQLITE_OK, let db = db else {
            if let db = db { sqlite3_close(db) }
            throw ProofError.failed("alpha-open")
        }
        sqlite3_busy_timeout(db, 3000)
        return db
    }
    static func identify(_ db: OpaquePointer) throws {
        try require(try PlatformProbe.scalar(db,"PRAGMA user_version")=="1","alpha-schema")
        try require(try PlatformProbe.scalar(db,"SELECT partition FROM meta WHERE id=1")==partition,"alpha-partition")
    }
    static func configure(_ db: OpaquePointer) throws {
        try PlatformProbe.exec(db, "PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON;")
        try require(try PlatformProbe.scalar(db,"PRAGMA journal_mode") == "wal","alpha-wal")
        try require(try PlatformProbe.scalar(db,"PRAGMA synchronous") == "2","alpha-full")
    }
    static func integer(_ db: OpaquePointer, _ sql: String) throws -> Int {
        guard let n = Int(try PlatformProbe.scalar(db,sql)), n >= 0 && n <= 10000 else { throw ProofError.failed("alpha-integer") }
        return n
    }
    static func statement<T>(_ db: OpaquePointer,_ sql: String,_ body: (OpaquePointer)throws->T)throws->T {
        var ptr: OpaquePointer?
        guard sqlite3_prepare_v2(db,sql,-1,&ptr,nil)==SQLITE_OK,let ptr=ptr else {
            if let ptr=ptr { sqlite3_finalize(ptr) }
            throw ProofError.failed("alpha-prepare")
        }
        defer { sqlite3_finalize(ptr) }
        return try body(ptr)
    }
    static func bind(_ s: OpaquePointer,_ index: Int32,_ value: String)throws {
        try require(sqlite3_bind_text(s,index,value,-1,transient)==SQLITE_OK,"alpha-bind")
    }
    static func bind(_ s: OpaquePointer,_ index: Int32,_ value: Int)throws {
        try require(sqlite3_bind_int64(s,index,Int64(value))==SQLITE_OK,"alpha-bind-int")
    }
    static func transaction<T>(_ db: OpaquePointer,_ write: Bool,_ body: ()throws->T)throws->T {
        try PlatformProbe.exec(db,write ? "BEGIN IMMEDIATE;" : "BEGIN;")
        do { let value=try body(); try PlatformProbe.exec(db,"COMMIT;"); return value }
        catch { try? PlatformProbe.exec(db,"ROLLBACK;"); throw error }
    }
    static func verified(_ db: OpaquePointer)throws->[String:Any] {
        try require(try PlatformProbe.scalar(db,"PRAGMA quick_check")=="ok","alpha-integrity")
        try require(try PlatformProbe.scalar(db,"PRAGMA user_version")=="1","alpha-schema")
        try require(try PlatformProbe.scalar(db,"SELECT partition FROM meta WHERE id=1")==partition,"alpha-partition")
        try require(try integer(db,"SELECT count(*) FROM meta")==1,"alpha-meta-count")
        let rev=try integer(db,"SELECT revision FROM meta WHERE id=1")
        let count=try integer(db,"SELECT count(*) FROM events")
        let last=try integer(db,"SELECT coalesce(max(seq),0) FROM events")
        try require(rev==count && rev==last,"alpha-sequence")
        let invalid=try integer(db,"SELECT count(*) FROM events WHERE seq<1 OR card<>(seq-1)%3 OR answer NOT IN(0,1) OR correct<>CASE WHEN answer=CASE WHEN card=1 THEN 1 ELSE 0 END THEN 1 ELSE 0 END")
        try require(invalid==0,"alpha-event-contract")
        let correct=try integer(db,"SELECT coalesce(sum(correct),0) FROM events")
        let card=cards[rev % cards.count]
        return ["status":"ready","partition":partition,"revision":rev,"correct":correct,"word":card.0,"choices":card.1,"time":"synthetic-ordinal-only","utc":"untrusted-no-utc-evidence"]
    }
    static func create() throws->[String:Any] {
        try require(try !exists(),"alpha-already-exists")
        let dir=try location()
        // Exclusive explicit creation. A partial creation is HOLD, never removed/reset.
        try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:false,attributes:[.protectionKey:FileProtectionType.completeUntilFirstUserAuthentication])
        let db=try open(dir.appendingPathComponent("practice.sqlite"),create:true)
        defer { sqlite3_close(db) }
        try configure(db)
        return try transaction(db,true){
            try PlatformProbe.exec(db,"CREATE TABLE meta(id INTEGER PRIMARY KEY CHECK(id=1),partition TEXT NOT NULL,revision INTEGER NOT NULL CHECK(revision BETWEEN 0 AND 10000)); CREATE TABLE events(seq INTEGER PRIMARY KEY CHECK(seq>0),command TEXT NOT NULL UNIQUE,card INTEGER NOT NULL CHECK(card BETWEEN 0 AND 2),answer INTEGER NOT NULL CHECK(answer IN(0,1)),correct INTEGER NOT NULL CHECK(correct IN(0,1))); INSERT INTO meta VALUES(1,'alpha01a-synthetic-v1',0); PRAGMA user_version=1;")
            return try verified(db)
        }
    }
    static func read()throws->[String:Any] {
        if try !exists(){ return ["status":"fresh","partition":partition,"utc":"untrusted-no-utc-evidence"] }
        let db=try open(try location().appendingPathComponent("practice.sqlite"))
        defer {sqlite3_close(db)}
        try identify(db)
        try configure(db)
        return try transaction(db,false){try verified(db)}
    }
    static func record(_ id: String,_ expected: Int,_ answer: Int)throws->[String:Any] {
        try require(UUID(uuidString:id) != nil && id==id.lowercased() && (0...9999).contains(expected) && (0...1).contains(answer),"alpha-intent")
        let db=try open(try location().appendingPathComponent("practice.sqlite"))
        defer {sqlite3_close(db)}
        try identify(db)
        try configure(db)
        return try transaction(db,true){
            let old=try verified(db)
            let prior=try statement(db,"SELECT seq,answer FROM events WHERE command=?"){ s -> (Int,Int)? in
                try bind(s,1,id)
                let rc=sqlite3_step(s)
                if rc==SQLITE_DONE{return nil}
                try require(rc==SQLITE_ROW,"alpha-receipt-read")
                return (Int(sqlite3_column_int64(s,0)),Int(sqlite3_column_int64(s,1)))
            }
            if let prior=prior {
                try require(prior.0==expected+1 && prior.1==answer,"alpha-command-conflict")
                var result=old;result["receiptSequence"]=prior.0;result["duplicate"]=true;return result
            }
            try require(old["revision"] as? Int == expected,"alpha-revision-conflict")
            let card=expected % cards.count
            try statement(db,"INSERT INTO events(seq,command,card,answer,correct) VALUES(?,?,?,?,?)"){s in
                try bind(s,1,expected+1);try bind(s,2,id);try bind(s,3,card);try bind(s,4,answer);try bind(s,5,answer==cards[card].2 ? 1:0)
                try require(sqlite3_step(s)==SQLITE_DONE,"alpha-insert")
            }
            try statement(db,"UPDATE meta SET revision=? WHERE id=1 AND revision=?"){s in
                try bind(s,1,expected+1);try bind(s,2,expected)
                try require(sqlite3_step(s)==SQLITE_DONE && sqlite3_changes(db)==1,"alpha-cas")
            }
            var result=try verified(db);result["receiptSequence"]=expected+1;result["duplicate"]=false
            return result
        }
    }
}
