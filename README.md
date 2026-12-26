# Price Watch

แอปติดตามราคาหุ้นและสินทรัพย์ที่สนใจ แยกจาก Port Monitor (คนละ repo คนละที่เก็บข้อมูล คนละ worker)
เปิดที่ `https://dopardaxx.github.io/PriceWatch/`

- **Trigger:** Buy / Sell / Observe พร้อมคำบรรยาย "ต้องดูอะไร" และ "เพราะอะไร"
- **Trigger อัตโนมัติ:** Base = Watch, Base หัก MOS (ค่าเริ่มต้น 30%) = Action, Bear = Full action
- **Valuation:** Bear / Base / Bull และ MOS พร้อมค่าก่อนหน้า
- **เช็ก thesis:** เปิดหุ้นทุกครั้งจะเตือนให้กลับไปเช็กใน deep dive กดคัดลอกคำถามไปวางในแชท แล้วนำ JSON ท้ายคำตอบกลับมาวางที่ "นำเข้า"
- **นำเข้า:** Excel (.xlsx), CSV, ตารางที่คัดลอกจาก Excel หรือ JSON
- **ราคา:** ดึงใหม่ทุก 2 ชั่วโมง

## แจ้งเตือนตอนปิดแอป
ต้องสร้าง Cloudflare Worker จาก `worker/watch-worker.js` ขั้นตอนอยู่ในแอป: ตั้งค่า → วิธีตั้งแจ้งเตือน
ต้องมี KV binding `DB`, Secret `ACCESS_KEY` และ Cron `0 */2 * * *`
- เตือนครั้งเดียวต่อการถึงเป้า จะเตือนอีกเมื่อราคาออกจากเป้าเกิน 1% แล้วกลับมา หรือเมื่อแก้ราคา trigger
- Cloudflare เก็บเฉพาะสัญลักษณ์ ชื่อ ราคา trigger และที่อยู่รับแจ้งเตือน คำบรรยายจะเก็บเมื่อเปิดตัวเลือกเท่านั้น
- ตัวที่ใส่ราคาเองจะไม่ถูกเช็กเบื้องหลัง

ทดสอบ worker: `node test/worker.test.mjs`

ทุกครั้งที่ปล่อยเวอร์ชันใหม่ เพิ่มเลขให้ตรงกัน 3 ที่: `VERSION` ใน `app.js`, `CACHE` ใน `sw.js` และ `?v=` ใน `index.html`
