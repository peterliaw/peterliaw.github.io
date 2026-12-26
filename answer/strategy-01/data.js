/* 課堂作答：設定檔
   FORM：通用 Google 表單（課堂作答）。entry 代號已於 2026-12-26 依表單預先填入連結核對。
   ASSIGNMENTS：每一份作答（個案或習題）一筆，網址用 ?k=代號 打開。
   新增個案時，只要在 ASSIGNMENTS 加一筆，QR code 指向 網址/?k=新代號 即可。 */

window.FORM = {
  base: "https://docs.google.com/forms/d/e/1FAIpQLSeewY8P_2rDkDgoeJQxqBBb-b2ordXVtfJ_efbdYvPkj5vs4A",
  entry: {
    sid:    "entry.524271747",     // 學號
    name:   "entry.324162882",    // 姓名
    course: "entry.1868274918",  // 課程
    unit:   "entry.161367276",    // 單元
    answer: "entry.2103518096"   // 答案（段落）
  }
};

window.ASSIGNMENTS = {
  "str01a": {
    type: "個案討論",
    course: "策略管理",
    chapter: "第 1 章　策略領導",
    title: "全聯與頂好：兩種超市的二十年",
    unitLabel: "STR-01 第1章 策略領導｜全聯與頂好：兩種超市的二十年（個案討論）",
    questions: [
      "兩家面對的是差不多的顧客和供應商，為什麼二十年後的結果差這麼多？請從個案中找出你認為最關鍵的三個差異，並說明理由。",
      "林敏雄說自己一開始「對零售業一點都不懂」。他接手後做的哪些選擇，塑造了全聯後來的競爭優勢？其中哪些選擇在當時其實很冒險？",
      "假如你是頂好在台灣的負責人，你會在哪一年、看到哪一個訊號時改變做法？你可能會遇到哪些來自香港總部的限制？",
      "全聯的做法能不能在另一個產業複製？哪些是只有林敏雄和全聯才有的條件？"
    ]
  }
};

window.DEFAULT_KEY = "str01a";
