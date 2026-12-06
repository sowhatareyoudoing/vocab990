import Foundation
import SQLite3
import CryptoKit
import JavaScriptCore
import CoreFoundation
import Security
import UIKit

// The only SQL caller is the bundled native-owned JSCore evaluator. No SQL bridge to WKWebView.
enum DeviceTrialStore {
    static let queue=DispatchQueue(label:"wor12d.device-trial.native")
    static let partition="device-trial-synthetic-v1"
    static let bundleID="com.gongbuowl.wor12d.devicetest01"
    static let clockID="virtual-ordinal-v1"
    static let engineHash="37b0c77ab467bd25be280d9fd14e2aa48152d97cace1eaaed6d2196da7b65d49"
    static let fixtureHash="72b853a45ebd1e4ea40293e2edb89d2da2c1886f7ad496db773a7d7ed3c9dabd"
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
    static func digest(_ data:Data)->String{SHA256.hash(data:data).map{String(format:"%02x",$0)}.joined()}
    static func admission()throws->URL{
        try require(Bundle.main.bundleIdentifier==bundleID,"trial-bundle")
        guard let profileURL=Bundle.main.url(forResource:"device-profile",withExtension:"json",subdirectory:"public"),
              let engineURL=Bundle.main.url(forResource:"native-engine",withExtension:"js",subdirectory:"public"),
              let profile=try JSONSerialization.jsonObject(with:Data(contentsOf:profileURL)) as? [String:Any] else{throw fail("trial-profile")}
        let expected:[String:Any]=["profile":partition,"bundle":bundleID,"clock":clockID,"engine":engineHash,"fixture":fixtureHash,"maxCommands":64,"production":false]
        try require(try json(profile)==json(expected),"trial-profile-mismatch")
        try require(try digest(Data(contentsOf:engineURL))==engineHash,"trial-engine-hash")
        return engineURL
    }
    static func regular(_ url:URL)throws{
        let v=try url.resourceValues(forKeys:[.isRegularFileKey,.isSymbolicLinkKey])
        try require(v.isRegularFile==true && v.isSymbolicLink != true,"trial-file-identity")
    }
    static func protect(_ url:URL)throws{
        #if !targetEnvironment(simulator)
        let fm=FileManager.default
        try fm.setAttributes([.protectionKey:FileProtectionType.complete],ofItemAtPath:url.path)
        try require((try fm.attributesOfItem(atPath:url.path)[.protectionKey] as? FileProtectionType) == .complete,"trial-file-protection")
        #endif
    }
    static func excluded(_ url:URL)throws{
        var u=url;var v=URLResourceValues();v.isExcludedFromBackup=true
        try u.setResourceValues(v)
        try require(try u.resourceValues(forKeys:[.isExcludedFromBackupKey]).isExcludedFromBackup==true,"trial-backup-exclusion")
    }
    static func markerQuery()->[String:Any]{[
        kSecClass as String:kSecClassGenericPassword,
        kSecAttrService as String:bundleID+".install",
        kSecAttrAccount as String:partition,
        kSecAttrSynchronizable as String:false
    ]}
    static func installMarker(_ base:URL)throws->Data?{
        #if targetEnvironment(simulator)
        // Unsigned simulator-only filesystem witness; NOT a Keychain or device protection proof.
        let file=base.appendingPathComponent("device-trial-simulator-install.marker")
        if try !FileManager.default.contentsOfDirectory(atPath:base.path).contains(file.lastPathComponent){return nil}
        try regular(file);return try Data(contentsOf:file)
        #else
        var q=markerQuery();q[kSecReturnData as String]=true;q[kSecMatchLimit as String]=kSecMatchLimitOne
        var item:CFTypeRef?
        let rc=SecItemCopyMatching(q as CFDictionary,&item)
        if rc==errSecItemNotFound{return nil}
        guard rc==errSecSuccess,let data=item as? Data else{throw fail("trial-keychain-read")}
        return data
        #endif
    }
    static func newInstallMarker(_ base:URL)throws->Data{
        let data=Data(UUID().uuidString.utf8)
        #if targetEnvironment(simulator)
        let file=base.appendingPathComponent("device-trial-simulator-install.marker")
        try data.write(to:file,options:.withoutOverwriting)
        #else
        var q=markerQuery();q[kSecValueData as String]=data;q[kSecAttrAccessible as String]=kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        try require(SecItemAdd(q as CFDictionary,nil)==errSecSuccess,"trial-keychain-create")
        #endif
        try require(try installMarker(base)==data,"trial-install-readback")
        return data
    }
    static func directory(_ op:String)throws->(URL,Bool){
        let fm=FileManager.default
        let base=try fm.url(for:.applicationSupportDirectory,in:.userDomainMask,appropriateFor:nil,create:true)
        let names=try fm.contentsOfDirectory(atPath:base.path)
        let dir=base.appendingPathComponent(partition,isDirectory:true),present=names.contains(partition)
        let existing=try installMarker(base)
        if !present && existing==nil{
            if op=="read"{return (dir,false)}
            try require(op=="create","trial-existing-required")
            // Marker first; any partial initialization deliberately holds, never silently resets.
            let marker=try newInstallMarker(base)
            try fm.createDirectory(at:dir,withIntermediateDirectories:false,attributes:[.protectionKey:FileProtectionType.complete])
            try protect(dir);try excluded(dir)
            let file=dir.appendingPathComponent("profile.marker")
            let payload=Data(try json(["profile":partition,"clock":clockID,"bundle":bundleID,"fixture":fixtureHash,"engine":engineHash,"install":digest(marker)]).utf8)
            try payload.write(to:file,options:.withoutOverwriting);try protect(file)
            try require(try Data(contentsOf:file)==payload,"trial-profile-readback")
            let db=dir.appendingPathComponent("journal.sqlite")
            try require(fm.createFile(atPath:db.path,contents:Data(),attributes:[.protectionKey:FileProtectionType.complete]),"trial-create-file")
            try protect(db)
            return (dir,true)
        }
        guard present,let marker=existing,op != "create" else{throw fail("trial-marker-ambiguity")}
        let attrs=try dir.resourceValues(forKeys:[.isDirectoryKey,.isSymbolicLinkKey,.isExcludedFromBackupKey])
        try require(attrs.isDirectory==true&&attrs.isSymbolicLink != true&&attrs.isExcludedFromBackup==true,"trial-directory")
        let file=dir.appendingPathComponent("profile.marker")
        try regular(file)
        let expected=Data(try json(["profile":partition,"clock":clockID,"bundle":bundleID,"fixture":fixtureHash,"engine":engineHash,"install":digest(marker)]).utf8)
        try require(try Data(contentsOf:file)==expected,"trial-install-profile-mismatch")
        try regular(dir.appendingPathComponent("journal.sqlite"))
        try protect(dir);try protect(file)
        return (dir,true)
    }
    static func protectJournal(_ dir:URL)throws{
        let names=try FileManager.default.contentsOfDirectory(atPath:dir.path)
        for name in ["journal.sqlite","journal.sqlite-wal","journal.sqlite-shm","journal.sqlite-journal"] where names.contains(name){
            let url=dir.appendingPathComponent(name);try regular(url);try protect(url)
        }
        try require(names.contains("journal.sqlite"),"trial-journal-missing")
    }
    static func sql(_ db:OpaquePointer,_ request:[String:Any])throws->Any{
        guard let op=request["op"] as? String else{throw fail("host-op")}
        if op=="sha" || op=="length"{
            guard let text=request["text"] as? String else{throw fail("host-text")}
            if op=="length"{return text.utf8.count}
            return SHA256.hash(data:Data(text.utf8)).map{String(format:"%02x",$0)}.joined()
        }
        guard let text=request["sql"] as? String,!text.isEmpty,text.utf8.count<100000 else{throw fail("host-sql")}
        if op=="exec"{try TrialSQL.exec(db,text);return NSNull()}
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
        // This separate target admits only a virtual synthetic trial, never production UTC.
        #if DEVICE_TRIAL
        try require(["read","create","execute","lookup","backup"].contains(op),"trial-op")
        let engineURL=try admission()
        let (dir,present)=try directory(op)
        if !present && op=="read"{return ["status":"fresh","partition":partition,"profile":partition,"time":clockID,"utc":"untrusted-no-utc-evidence"]}
        try require(present,"trial-existing-required")
        try protectJournal(dir)
        let path=dir.appendingPathComponent("journal.sqlite")
        var db:OpaquePointer?
        let flags=SQLITE_OPEN_READWRITE | SQLITE_OPEN_FULLMUTEX // file was exclusively admitted above
        guard sqlite3_open_v2(path.path,&db,flags,nil)==SQLITE_OK,let db=db else{
            if let db=db{sqlite3_close(db)}
            throw fail("native-open")
        }
        defer{sqlite3_close(db)}
        guard let context=JSContext() else{throw fail("native-engine-missing")}
        var jsError:String?
        context.exceptionHandler={_,e in jsError=e?.toString() ?? "native-js-exception"}
        let host:@convention(block)(String)->String = {raw in
            do{
                guard let request=try decode(raw) as? [String:Any] else{throw fail("host-request")}
                return try json(["ok":true,"value":try sql(db,request)])
            }catch{return (try? json(["ok":false,"error":String(describing:error)])) ?? "{\"ok\":false}"}
        }
        context.setObject(host,forKeyedSubscript:"__alphaNative" as NSString)
        context.evaluateScript(try String(contentsOf:engineURL,encoding:.utf8))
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
        try protectJournal(dir)
        try require(v["partition"] as? String=="alpha01-test-only-v1","inner-evaluator-partition")
        var trial=v;trial["partition"]=partition;trial["profile"]=partition;trial["time"]=clockID;trial["utc"]="untrusted-no-utc-evidence"
        if op=="backup"{
            guard let raw=v["backup"] as? String,let inner=try decode(raw) as? [String:Any],let head=inner["head"] else{throw fail("trial-backup")}
            // Never expose an unlabelled production-compatible backup through the trial plugin.
            trial["backup"]=try json(["profile":partition,"clock":clockID,"utc":"untrusted-no-utc-evidence","fixture":fixtureHash,"engine":engineHash,"format":502,"head":head,"payloadSHA256":digest(Data(raw.utf8)),"payload":raw])
        }
        return trial
        #else
        throw fail("trial-profile-disabled-HOLD")
        #endif
    }
}
