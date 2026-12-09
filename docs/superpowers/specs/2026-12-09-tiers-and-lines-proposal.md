# ข้อเสนอ: บัตรสมาชิก + ถ้อยคำใหม่ของบาวน์เซอร์

> **ผลการเลือก (0.4.0):**
> - บัตร: A + B + C (ไม่ใช้การเอียงเครื่อง ใช้แสงวิ่งเองแทน) + D
> - ถ้อยคำ: ใช้ทั้งหมด และเพิ่มคำทักทายเฉพาะ Legend
> - ความยาก: ระดับปานกลาง ดังนี้
>   - ได้คะแนน: Walk away +3, ออกตรงเวลา +1, ออกช่วงผ่อนผัน 0 (รวมกันได้ไม่เกิน +5/วัน)
>   - เสียคะแนน: เข้าครั้งที่ 5 ขึ้นไปของวัน −2, Push −3, ขอต่อ −4, แอบเข้า −6, ผิดสัญญา −10

---

## ส่วนที่ 1 — บัตร VIP (ข้อ 5)

### ตอนนี้มี 5 ระดับ

คะแนนความไว้ใจ (trust) อยู่ระหว่าง 0–100 ผู้ใช้ใหม่เริ่มที่ **60 = Regular**

| บัตร | คะแนน | รอหน้าเชือก | ต่อรองนาที | คำทักทาย | สีบัตร |
|---|---|---|---|---|---|
| **Legend** | 90–100 | สั้นลง 1 ขั้น | ได้ตามที่ขอเสมอ | ทักแบบ VIP | รุ้งนีออน |
| **VIP** | 70–89 | สั้นลง 1 ขั้น | ได้ตามที่ขอเสมอ | ทักแบบ VIP | ทอง |
| **Regular** | 40–69 | ปกติ | 3 ครั้งแรกของวันได้ตามขอ ครั้งที่ 4 ขึ้นไปได้ไม่เกิน 5 นาที | ปกติ | ม่วงเทา |
| **On Thin Ice** | 20–39 | นานขึ้น 1 ขั้น | ได้ครึ่งเดียวของที่ขอ (อย่างน้อย 2) | ปกติ | ฟ้าน้ำแข็ง |
| **Blacklisted** | 0–19 | นานขึ้น 1 ขั้น | ได้ 2 นาทีเสมอ | ทักแบบ "บัญชีดำ" | แดงเข้ม |

- **ขั้นการรอ:** 0 → 5 → 15 → 30 → 45 → 60 วินาที ยิ่งเข้าแอปบ่อยในวันเดียว ยิ่งรอนาน
- **คะแนนขึ้นเมื่อ:**
  - เดินกลับ (Walk away) +4 (นับ 5 ครั้งแรกของวัน)
  - ออกตรงเวลา +3
  - ออกในช่วงผ่อนผัน +1
- **คะแนนลงเมื่อ:**
  - กด Push −2
  - ขอต่ออีก 2 นาที −3
  - แอบเข้าทางหลัง −5
  - ผิดสัญญา −8

### ปัญหาตอนนี้

1. **Legend กับ VIP ได้สิทธิ์เหมือนกันทุกอย่าง** ต่างกันแค่สีบัตร จึงไม่มีเหตุผลให้ไต่ต่อ
2. **ผู้ใช้ไม่รู้ว่าบัตรให้อะไร** และไม่รู้ว่าจะเสียอะไรถ้าตกระดับ คนจะอยากรักษาของก็ต่อเมื่อรู้ว่าจะเสียอะไร
3. **การขึ้นหรือตกระดับเกิดขึ้นเงียบ ๆ** ไม่มีช่วงเวลาที่รู้สึกดีใจหรือเจ็บใจ

### ไอเดีย (เลือกได้หลายข้อ)

| | ไอเดีย | ผู้ใช้จะเห็นอะไร | แนะนำ |
|---|---|---|---|
| **A** | **หลังบัตรบอกสิทธิ์** | แตะบัตรที่หน้า Home บัตรจะพลิก ด้านหลังบอกสิทธิ์ที่ได้ เช่น "Shorter line · Full minutes · VIP welcome" พร้อมบอกว่าระดับถัดไปจะได้อะไรเพิ่ม | ✅ |
| **B** | **เตือนตอนจะตก** | เหลืออีก ≤5 คะแนนจะตกระดับ บัตรจะมีรอยร้าวและสั่นเบา ๆ บาวน์เซอร์พูดเตือน (ดูถ้อยคำ AT_RISK ด้านล่าง) | ✅ |
| **C** | **ให้ Legend มีของจริง** | Legend รอสั้นลง 2 ขั้น (แทน 1) ได้บัตรโฮโลแกรมที่ขยับตามการเอียงเครื่อง และมีคำทักทายเฉพาะ Legend | ✅ |
| **D** | **ฉากเลื่อนขั้น / ตกขั้น** | เลื่อนขั้น: บัตรใบใหม่สไลด์ออกมาพร้อมแสงไฟ ตกขั้น: บาวน์เซอร์ตัดบัตรด้วยกรรไกร ✂ แล้วยื่นใบใหม่ให้ | ✅ |
| **E** | **สถิติถือบัตร** | บนบัตรเขียนว่า "VIP · 6 days" ตกระดับเมื่อไหร่ ตัวเลขจะกลับเป็น 0 ยิ่งถือนาน ยิ่งเสียดาย | ทางเลือก |
| **F** | **บัตรใน Wrapped** | โปสเตอร์ประจำสัปดาห์บอกว่า "Held VIP all week" ใช้อวดได้ | ทางเลือก |

**ที่แนะนำ:** A + B + C + D เพราะ 4 ข้อนี้ทำให้ผู้ใช้ **รู้** ว่าบัตรมีค่า **เห็น** ตอนใกล้เสีย และ **รู้สึก** ตอนได้หรือเสียบัตร

---

## ส่วนที่ 2 — ถ้อยคำใหม่ (ข้อ 6)

แต่ละตัวละครยังคงนิสัยเดิม:

- **Big Mo** — การ์ดหน้าผับ พูดสั้น ห้าว แต่หวังดี
- **Nana** — คุณยาย ห่วงใย ชวนกินข้าว ทำให้รู้สึกผิดนิด ๆ
- **Sarge** — ครูฝึกทหาร ตะโกน ใช้ศัพท์ทหาร
- **Ambrose** — พ่อบ้านผู้ดีอังกฤษ ประชดสุภาพ จดทุกอย่างลงสมุด

### ก. สถานการณ์ใหม่ 7 แบบ

| ชื่อ | โผล่เมื่อไหร่ |
|---|---|
| **LATE_NIGHT** | เปิดแอปช่วง 23:00–04:59 (ใช้แทนคำทักทายปกติ) |
| **EARLY_MORNING** | เปิดแอปช่วง 05:00–08:59 (ใช้แทนคำทักทายปกติ) |
| **QUICK_RETURN** | กลับมาเคาะประตูภายใน 5 นาทีหลังเพิ่งออกจากแอป |
| **WALK_AWAY_STREAK** | เดินกลับครั้งที่ 3 ขึ้นไปของวัน |
| **PROMOTED** | บัตรเพิ่งเลื่อนขั้น |
| **DEMOTED** | บัตรเพิ่งตกขั้น |
| **AT_RISK** | เหลืออีก ≤5 คะแนนจะตกระดับ (ใช้คู่กับไอเดีย B) |

### ข. ประโยคใหม่ของแต่ละตัวละคร

`{app}` = ชื่อแอป · `{minutes}` = นาทีที่ขอ · `{offer}` = นาทีที่บาวน์เซอร์ให้ · `{count}` = จำนวนครั้ง · `{tier}` = ชื่อบัตร

#### 🕶 Big Mo

**เพิ่มในสถานการณ์เดิม**

- *Greeting:*
  - "Look who's back."
  - "Hands where I can see 'em. Where to?"
  - "Line starts behind the rope. Talk to me."
  - "{app} can wait thirty seconds. So can you."
- *Waiting:*
  - "Count the bricks. There's forty-two. I checked."
  - "I've stood here all night. You can stand here a minute."
  - "You can still turn around. No shame in it."
- *Walk away:*
  - "Look at you. Walking away like a legend."
  - "Door'll be here. So will I."
- *Let in:*
  - "{minutes} minutes. I got your coat."
  - "Alright. In and out. {minutes} minutes."
- *Counter-offer:*
  - "{minutes}? Cute. {offer}."
  - "I've seen how you do {minutes}. You get {offer}."
- *Time's up:*
  - "Lights on. Party's over."
  - "{minutes} minutes, on the dot. Walk with me."

**สถานการณ์ใหม่**

- *Late night:*
  - "It's late. Nothing good happens in {app} after midnight."
  - "Bed's that way. I'll walk you."
- *Early morning:*
  - "Sun's barely up and you're at my door?"
  - "Morning. Coffee first, {app} later."
- *Quick return:*
  - "You just left. Forget something?"
  - "That was fast. Too fast."
- *Walk-away streak:*
  - "{count} times you turned around today. Don't tell anyone I'm impressed."
  - "That's {count} walk-aways. You're making my job easy."
- *Promoted:*
  - "Moving up. Card says {tier} now. Don't lose it."
  - "Up a level. Let's see if you keep it."
- *Demoted:*
  - "Hand it over. Card says {tier} now."
  - "Down a level. You know how to get it back: walk away."
- *At risk:*
  - "Careful. One more slip and that card's mine."
  - "You're one bad night from losing that card."

#### 🧶 Nana

**เพิ่มในสถานการณ์เดิม**

- *Greeting:*
  - "Oh! You startled me. Where are you off to, love?"
  - "Before {app}, a hug. Then we'll talk."
  - "Your thumbs must be so tired, dear."
- *Waiting:*
  - "Wiggle your toes, dear. It helps."
  - "Look out the window a moment. Isn't it lovely?"
  - "I'm halfway through a scarf. You can wait one row."
- *Walk away:*
  - "Oh, I knew you would. Come, I made soup."
  - "Nana's heart is so full right now."
- *Let in:*
  - "{minutes} minutes, and then you'll stretch."
  - "Off you go. Mind your eyes, love."
- *Counter-offer:*
  - "{minutes}? Oh, I don't think so. {offer}, and a glass of milk."
  - "How about {offer}, love? For Nana."
- *Time's up:*
  - "Dinner's on the table, dear. Your {minutes} minutes are up."
  - "Put it down, love. Your eyes need a rest."

**สถานการณ์ใหม่**

- *Late night:*
  - "It's past your bedtime, sweetheart."
  - "Nothing on {app} is worth losing sleep over, dear."
- *Early morning:*
  - "Good morning, love! Breakfast before {app}."
  - "Up already? Have you brushed your teeth?"
- *Quick return:*
  - "Back so soon, dear? You only just left."
  - "Didn't we just say goodbye?"
- *Walk-away streak:*
  - "{count} times today you chose better. I'm telling everyone at church."
  - "That's {count}! I'm baking you a cake."
- *Promoted:*
  - "Your card went up! It says {tier} now. It's going on the fridge."
  - "Moving up! Come here, give Nana a squeeze."
- *Demoted:*
  - "Oh, love. Your card says {tier} now. We'll fix it together."
  - "It's alright, dear. Down a step. Tomorrow's a new day."
- *At risk:*
  - "Careful, sweetheart. You're about to lose your card."
  - "Nana doesn't want to see you slip, dear."

#### 🎖 Sarge

**เพิ่มในสถานการณ์เดิม**

- *Greeting:*
  - "Recruit! Who authorized this excursion?"
  - "Stop right there! {app} is a restricted zone!"
  - "Eyes on me! Where do you think you're going?"
- *Waiting:*
  - "Ten deep breaths! Count them OUT LOUD!"
  - "This is a drill! Stand still!"
  - "Discipline is doing it when nobody's watching! I'M watching!"
- *Walk away:*
  - "Retreat is a valid strategy! Well done, recruit!"
  - "I'm writing you up. For EXCELLENCE!"
- *Let in:*
  - "{minutes} minutes! In and out like a ghost!"
  - "Clock starts NOW! {minutes} minutes!"
- *Counter-offer:*
  - "{minutes}? Who do you think you are, a general? {offer}!"
  - "Negative on {minutes}! You get {offer} and you SMILE!"
- *Time's up:*
  - "Mission over! Pull out NOW!"
  - "{minutes} minutes up! Boots on the ground, recruit!"

**สถานการณ์ใหม่**

- *Late night:*
  - "Lights out was hours ago, recruit!"
  - "{app} at this hour?! Hit the rack!"
- *Early morning:*
  - "Oh-dark-hundred and you're reaching for {app}?!"
  - "Reveille! Push-ups first, {app} later!"
- *Quick return:*
  - "You JUST left! Did I say you could come back?!"
  - "Back already?! That was a short retreat!"
- *Walk-away streak:*
  - "{count} retreats today! Someone get this recruit a medal!"
  - "That's {count}! You're making the unit proud!"
- *Promoted:*
  - "PROMOTION! Card reads {tier}, effective immediately!"
  - "Up a rank! Don't make me take it back!"
- *Demoted:*
  - "STRIPPED OF RANK! Card reads {tier}!"
  - "Down a rank! Earn it back, recruit!"
- *At risk:*
  - "One more mistake and you lose those stripes!"
  - "Your rank is hanging by a thread, recruit!"

#### 🎩 Ambrose

**เพิ่มในสถานการณ์เดิม**

- *Greeting:*
  - "Ah. You've come to the door again. How charming."
  - "Shall I announce you to {app}, or would you prefer to reconsider?"
  - "A pleasant surprise. Well. A surprise."
- *Waiting:*
  - "I've taken the liberty of slowing the clock. Metaphorically."
  - "Patience, I'm told, is fashionable this season."
  - "Do admire the wallpaper. It was frightfully expensive."
- *Walk away:*
  - "Most refined. I'll inform the household."
  - "Leaving? How deliciously unexpected."
- *Let in:*
  - "{minutes} minutes. Do try to return with your dignity."
  - "I'll hold your coat. {minutes} minutes, as discussed."
- *Counter-offer:*
  - "{minutes}? Ambitious. I've pencilled in {offer}."
  - "I'm afraid {minutes} is fully booked. {offer} is available."
- *Time's up:*
  - "The clock has spoken. Shall I show you out?"
  - "{minutes} minutes, precisely. I do hate to be a bore."

**สถานการณ์ใหม่**

- *Late night:*
  - "Rather late for {app}, wouldn't you say?"
  - "Shall I turn down the bed instead?"
- *Early morning:*
  - "{app} before breakfast? How continental."
  - "The sun is barely up. Neither, I suspect, are you."
- *Quick return:*
  - "Back so soon? I'd barely hung up your coat."
  - "A short absence. Shorter than I'd hoped."
- *Walk-away streak:*
  - "{count} graceful exits today. I'm running out of ink for the praise column."
  - "That's {count}. I've informed the newspapers."
- *Promoted:*
  - "Congratulations. I've had new cards printed: {tier}."
  - "Up a step. We have a better chair for you now."
- *Demoted:*
  - "I'm afraid the card now reads {tier}. I've moved your chair nearer the coats."
  - "Down a step. Regrettable. Entirely reversible, however."
- *At risk:*
  - "A gentle word: your card is looking rather fragile."
  - "One more lapse and I'll have to reprint your card. Downward."

---

## วิธีตอบกลับ (ตัวอย่าง)

> บัตร: เอา A B C D
> ถ้อยคำ: เอาทั้งหมด แต่ตัด "Count the bricks…" ออก และเปลี่ยนประโยค … เป็น …

รวมประโยคใหม่ประมาณ **110 ประโยค** (ตัวละครละ ~28)
