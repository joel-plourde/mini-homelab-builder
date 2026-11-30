const url=Deno.env.get("SUPABASE_URL")!,key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"content-type,apikey,authorization","Access-Control-Allow-Methods":"POST,OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"};
const out=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers});
async function db(path:string,method="GET",body?:unknown){const r=await fetch(url+"/rest/v1/"+path,{method,headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:"return=representation"},body:body===undefined?undefined:JSON.stringify(body)});if(!r.ok)throw Error("Database request failed");return await r.json()}
const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))).map(x=>x.toString(16).padStart(2,"0")).join("");
const token=()=>crypto.randomUUID().replaceAll("-","")+crypto.randomUUID().replaceAll("-","");
const valid=(s:unknown)=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const uuid=(s:unknown)=>typeof s==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(s);
const fields=["page","panel","appearance","build","notes","estimate","power","network","accent","appearanceAccent","buildAccent","notesAccent","estimateAccent","powerAccent","networkAccent"];
async function adminAllowed(t:unknown){return valid(t)&&(await db("mhl_admin?select=singleton&token_hash=eq."+await hash(t as string))).length>0}
async function editAllowed(id:unknown,e:unknown){return uuid(id)&&valid(e)&&(await db("mhl_builds?select=id&id=eq."+id+"&edit_hash=eq."+await hash(e as string))).length>0}
const noteFields = "id,body,done,created_at";
async function handleNotes(b: Record<string, unknown>) {
  if (!(await adminAllowed(b.token))) return out({error: "Owner access required"}, 403);

  if (b.action === "notesList") {
    if (typeof b.done !== "boolean") return out({error: "Invalid queue"}, 400);
    if (b.before != null && !(Number.isSafeInteger(b.before) && Number(b.before) > 0)) {
      return out({error: "Invalid cursor"}, 400);
    }
    const cursor = b.before == null ? "" : "&id=lt." + b.before;
    const rows = await db("mhl_admin_notes?select=" + noteFields +
      "&done=eq." + b.done + cursor + "&order=id.desc&limit=31");
    return out({notes: rows.slice(0, 30), next: rows.length > 30 ? rows[29].id : null});
  }

  if (b.action === "noteAdd") {
    const body = typeof b.body === "string" ? b.body.trim() : "";
    if (!uuid(b.requestId) || !body || body.length > 3000) return out({error: "Invalid note"}, 400);
    // A retry after a lost response returns the note already saved by this request.
    try {
      const rows = await db("mhl_admin_notes?select=" + noteFields, "POST",
        {request_id: b.requestId, body});
      return out(rows[0], 201);
    } catch (error) {
      const [saved] = await db("mhl_admin_notes?select=" + noteFields + "&request_id=eq." + b.requestId);
      if (saved && saved.body === body) return out(saved);
      throw error;
    }
  }

  if (!Number.isSafeInteger(b.id) || Number(b.id) <= 0 || typeof b.done !== "boolean") {
    return out({error: "Invalid note status"}, 400);
  }
  const [updated] = await db("mhl_admin_notes?select=" + noteFields + "&id=eq." + b.id,
    "PATCH", {done: b.done});
  return updated ? out(updated) : out({error: "Note no longer exists"}, 404);
}

Deno.serve(async req=>{if(req.method==="OPTIONS")return new Response(null,{headers});if(req.method!=="POST")return out({error:"Method"},405);try{const raw=await req.text();if(raw.length>110000)return out({error:"Too large"},413);const b=JSON.parse(raw);
if (["notesList", "noteAdd", "noteStatus"].includes(b.action)) return await handleNotes(b);
if(b.action==="theme")return out((await db("mhl_theme_revisions?select=id,colors,created_at&order=id.desc&limit=1"))[0]);
if(b.action==="prices")return out(await db("mhl_price_observations?select=*&order=observed_on.asc&limit=5000"));
if(b.action==="admin"||b.action==="themeSave"||b.action==="history"){if(!valid(b.token))return out({error:"Unauthorized"},403);const a=await db("mhl_admin?select=singleton&token_hash=eq."+await hash(b.token));if(!a.length)return out({error:"Unauthorized"},403);if(b.action==="admin")return out({ok:true});if(b.action==="history")return out(await db("mhl_theme_revisions?select=*&order=id.desc&limit=100"));const c=b.colors;if(!c||typeof c!=="object"||Array.isArray(c)||Object.entries(c).some(([k,v])=>!fields.includes(k)||typeof v!=="string"||!/^#[0-9a-f]{6}$/i.test(v)))return out({error:"Invalid colors"},400);return out((await db("mhl_theme_revisions","POST",{colors:c}))[0]);}
if(b.action==="editAccess"){return await editAllowed(b.id,b.edit)?out({ok:true}):out({error:"Invalid edit link"},403)}
if(b.action==="load"){if(!uuid(b.id))return out({error:"Invalid link"},400);const a=await db("mhl_builds?select=id,name,payload,updated_at,revision&id=eq."+b.id);return a.length?out(a[0]):out({error:"Not found"},404);}
if(b.action==="save"){if(b.id?!(await editAllowed(b.id,b.edit)):!(await adminAllowed(b.token)))return out({error:"Private save link required"},403);if(typeof b.name!=="string"||!b.name.trim()||b.name.length>100||!b.payload||typeof b.payload!=="object"||Array.isArray(b.payload)||JSON.stringify(b.payload).length>95000)return out({error:"Invalid build"},400);const row={name:b.name.trim(),payload:b.payload,updated_at:new Date().toISOString()};if(b.id){if(!uuid(b.id)||!valid(b.edit))return out({error:"Edit link required"},403);const a=await db("mhl_builds?id=eq."+b.id+"&edit_hash=eq."+await hash(b.edit),"PATCH",row);return a.length?out({id:a[0].id,revision:a[0].revision}):out({error:"Invalid edit link"},403);}const edit=token();const a=await db("mhl_builds","POST",{...row,edit_hash:await hash(edit)});return out({id:a[0].id,edit,revision:a[0].revision});}
if(b.action==="delete"){if(!uuid(b.id)||!valid(b.edit))return out({error:"Edit link required"},403);const a=await db("mhl_builds?id=eq."+b.id+"&edit_hash=eq."+await hash(b.edit),"DELETE");return a.length?out({ok:true}):out({error:"Invalid edit link"},403);}
return out({error:"Unknown action"},400);}catch(e){return out({error:"Request failed"},400);}});
