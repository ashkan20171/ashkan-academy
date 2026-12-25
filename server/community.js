export function validatePost(input) {
  const title=typeof input?.title==='string'?input.title.trim():''
  const body=typeof input?.body==='string'?input.body.trim():''
  if(title.length<3||title.length>120)return {valid:false,error:'عنوان باید بین ۳ تا ۱۲۰ نویسه باشد.'}
  if(body.length<5||body.length>4000)return {valid:false,error:'متن گفتگو باید بین ۵ تا ۴۰۰۰ نویسه باشد.'}
  return {valid:true,title,body}
}
export function validateComment(input) {
  const body=typeof input?.body==='string'?input.body.trim():''
  if(body.length<2||body.length>1500)return {valid:false,error:'پاسخ باید بین ۲ تا ۱۵۰۰ نویسه باشد.'}
  return {valid:true,body}
}
