// 課程即時公告白板 設定檔
// 註冊 Supabase 後，把 Project URL 與 publishable（或 anon）key 貼在下面兩行的引號裡。
// 這兩個值本來就設計成可以公開；管理員金鑰（service_role / secret）絕對不要貼在這裡。
// 兩行都空白時，白板會以「示範模式」運作：資料只存在這台電腦的瀏覽器裡。
window.LB_CONFIG = {
  SUPABASE_URL: 'https://mqthdppdyuaohautedhm.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_YddkPbjwe53nOi-4SQ9ogA_EhyRZYuQ',
  // 學生要開的正式網址（QR code 會用這個）
  SITE_BASE: 'https://peterliaw.github.io/board/'
};
