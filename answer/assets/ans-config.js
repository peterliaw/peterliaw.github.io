/* 學生作答（Supabase 版）設定檔
   這兩個值和白板用的是同一個 Supabase 專案，本來就設計成可以公開。
   管理員金鑰（service_role / secret）絕對不要放在這裡。 */
window.ANS_CONFIG = {
  SUPABASE_URL: "https://mqthdppdyuaohautedhm.supabase.co",
  SUPABASE_KEY: "sb_publishable_YddkPbjwe53nOi-4SQ9ogA_EhyRZYuQ",
  // 雲端連不上時的備案：打開已填好的 Google 表單（舊的通用課堂作答表單）
  FORM: {
    base: "https://docs.google.com/forms/d/e/1FAIpQLSeewY8P_2rDkDgoeJQxqBBb-b2ordXVtfJ_efbdYvPkj5vs4A",
    entry: { sid:"entry.524271747", name:"entry.324162882", course:"entry.1868274918", unit:"entry.161367276", answer:"entry.2103518096" }
  }
};
