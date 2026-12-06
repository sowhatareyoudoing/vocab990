import Foundation
import SQLite3
import CryptoKit
import JavaScriptCore
import CoreFoundation

// The only SQL caller is the bundled native-owned JSCore evaluator. No SQL bridge to WKWebView.
enum AlphaDomainStore {
    static let queue=DispatchQueue(label:"wor12d.alpha01b.native")
    static let partition="alpha01-test-only-v1"
    static let transient=unsafeBitCast(-1,to:sqlite3_destructor_type.self)
    static let T=1796439600000
    static func fail(_ reason:String)->Error{ProofError.failed(reason)}
    static func json(_ v:Any)throws->String{
        let data=try JSONSerialization.data(withJSONObject:v,options:[.fragmentsAllowed,.sortedKeys,.withoutEscapingSlashes])
        return String(decoding:data,as:UTF8.self)
    }
    static func decode(_ s:String)throws->Any{try JSONSerialization.jsonObject(with:Data(s.utf8),options:[.fragmentsAllowed])}
    static func integer(_ v:Any?)throws->Int{
        guard let n=v as? NSNumber,CFGetTypeID(n) != CFBooleanGetTypeID(),
              n.doubleValue.isFinite,n.doubleValue.rounded(.towardZero)==n.doubleValue,
              abs(n.doubleValue)<=9007199254740991 else{throw fail("native-integer")}
        return n.intValue
    }
    static func directory()throws->(URL,Bool){
        let base=try FileManager.default.url(for:.applicationSupportDirectory,in:.userDomainMask,appropriateFor:nil,create:true)
        let present=try FileManager.default.contentsOfDirectory(atPath:base.path).contains(partition)
        return (base.appendingPathComponent(partition,isDirectory:true),present)
    }
    static func sql(_ db:OpaquePointer,_ request:[String:Any])throws->Any{
        guard let op=request["op"] as? String else{throw fail("host-op")}
        if op=="sha" || op=="length"{
            guard let text=request["text"] as? String else{throw fail("host-text")}
            if op=="length"{return text.utf8.count}
            return SHA256.hash(data:Data(text.utf8)).map{String(format:"%02x",$0)}.joined()
        }
        guard let text=request["sql"] as? String,!text.isEmpty,text.utf8.count<100000 else{throw fail("host-sql")}
        if op=="exec"{try PlatformProbe.exec(db,text);return NSNull()}
        try require(op=="query" || op=="run","host-query-op")
        guard let args=request["args"] as? [Any] else{throw fail("host-args")}
        var stmt:OpaquePointer?
        let rc=sqlite3_prepare_v2(db,text,-1,&stmt,nil)
        defer{sqlite3_finalize(stmt)}
        guard rc==SQLITE_OK,let stmt=stmt else{throw fail("host-prepare")}
        try require(sqlite3_bind_parameter_count(stmt)==Int32(args.count),"host-bind-count")
        for (i,arg) in args.enumerated(){
            let index=Int32(i+1),status:Int32
            if arg is NSNull{status=sqlite3_bind_null(stmt,index)}
            else if let s=arg as? String{status=sqlite3_bind_text(stmt,index,s,-1,transient)}
            else{status=sqlite3_bind_int64(stmt,index,Int64(try integer(arg)))}
            try require(status==SQLITE_OK,"host-bind")
        }
        if op=="run"{try require(sqlite3_step(stmt)==SQLITE_DONE,"host-write");return ["changes":Int(sqlite3_changes(db))]}
        let columns=(0..<sqlite3_column_count(stmt)).map{String(cString:sqlite3_column_name(stmt,$0))}
        var rows=[[Any]]()
        while true{
            let code=sqlite3_step(stmt)
            if code==SQLITE_DONE{break}
            try require(code==SQLITE_ROW,"host-read")
            var row=[Any]()
            for i in 0..<sqlite3_column_count(stmt){
                switch sqlite3_column_type(stmt,i){
                case SQLITE_NULL:row.append(NSNull())
                case SQLITE_INTEGER:row.append(Int(sqlite3_column_int64(stmt,i)))
                case SQLITE_TEXT:
                    guard let s=sqlite3_column_text(stmt,i) else{throw fail("host-text-column")}
                    row.append(String(decoding:UnsafeBufferPointer(start:s,count:Int(sqlite3_column_bytes(stmt,i))),as:UTF8.self))
                default:throw fail("host-column-type")
                }
            }
            rows.append(row)
            try require(rows.count<=100000,"host-row-limit")
        }
        return ["columns":columns,"rows":rows]
    }
    static func handle(_ op:String,intent:[String:Any]?=nil)throws->[String:Any]{
        // No release or real-device clock authority is fabricated. All Gate2 writes are simulator Debug only.
        #if DEBUG && targetEnvironment(simulator)
        let (dir,present)=try directory()
        if !present && op=="read"{return ["status":"fresh","partition":partition,"utc":"untrusted-no-utc-evidence"]}
        if op=="create"{
            try require(!present,"native-already-exists")
            try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:false,attributes:[.protectionKey:FileProtectionType.completeUntilFirstUserAuthentication])
        }else{try require(present,"native-existing-required")}
        let path=dir.appendingPathComponent("journal.sqlite")
        var db:OpaquePointer?
        let flags=SQLITE_OPEN_READWRITE | SQLITE_OPEN_FULLMUTEX | (op=="create" ? SQLITE_OPEN_CREATE : 0)
        guard sqlite3_open_v2(path.path,&db,flags,nil)==SQLITE_OK,let db=db else{
            if let db=db{sqlite3_close(db)}
            throw fail("native-open")
        }
        defer{sqlite3_close(db)}
        guard let context=JSContext(),let url=Bundle.main.url(forResource:"native-engine",withExtension:"js",subdirectory:"public") else{throw fail("native-engine-missing")}
        var jsError:String?
        context.exceptionHandler={_,e in jsError=e?.toString() ?? "native-js-exception"}
        let host:@convention(block)(String)->String = {raw in
            do{
                guard let request=try decode(raw) as? [String:Any] else{throw fail("host-request")}
                return try json(["ok":true,"value":try sql(db,request)])
            }catch{return (try? json(["ok":false,"error":String(describing:error)])) ?? "{\"ok\":false}"}
        }
        context.setObject(host,forKeyedSubscript:"__alphaNative" as NSString)
        context.evaluateScript(try String(contentsOf:url,encoding:.utf8))
        if let e=jsError{throw fail("engine-load "+e)}
        var input:[String:Any]=["op":op]
        if let intent=intent{
            input["intent"]=intent
            if op=="execute"{
                let rev=try integer(intent["expectedRevision"])
                try require((0..<64).contains(rev),"native-revision-limit")
                // Deterministic synthetic fixture only; not wall time or authenticated time evidence.
                input["admission"]=["event":T+rev*1000,"accepted":T+rev*1000+20]
            }
        }
        guard let result=context.objectForKeyedSubscript("alphaDispatch")?.call(withArguments:[try json(input)])?.toString() else{throw fail("engine-dispatch")}
        if let e=jsError{throw fail("engine-exception "+e)}
        guard let envelope=try decode(result) as? [String:Any] else{throw fail("engine-envelope")}
        guard envelope["ok"] as? Bool==true,let v=envelope["value"] as? [String:Any] else{throw fail(envelope["error"] as? String ?? "engine-rejected")}
        return v
        #else
        throw fail("real-time-HOLD")
        #endif
    }
}
