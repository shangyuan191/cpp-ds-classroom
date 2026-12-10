# C++ 資料結構教室

給高中生的互動式 C++ 教材：堆疊、佇列、火車調度（Rails）、遞迴。

- 每個單元有生活例子、可以操作的動畫、逐步執行的程式碼與小測驗。
- 內建線上評測（教學用 C++ 直譯器，在瀏覽器裡執行），共 19 題練習題，支援 AC / WA / CE / RE / TLE。
- 網址：https://shangyuan191.github.io/cpp-ds-classroom/

## 新增單元

1. 在 `js/units/` 新增教材檔（呼叫 `App.unit({...})`）。
2. 在 `js/problems/` 新增題庫檔（呼叫 `App.problem({...})`）。
3. 在 `index.html` 加上這兩個 `<script>`，並移除 `js/home.js` 裡對應的「即將推出」佔位。
