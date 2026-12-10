package com.velvetrope.core

import com.velvetrope.core.Situation.*

/**
 * Everything the bouncers say. Placeholders: {app} {excuse} {count} {nth} {minutes} {offer} {tier}.
 * Adding a line is safe; LineBookTest checks every persona covers every situation.
 */
internal object Scripts {
    private val bigMo = mapOf(
        GREETING to listOf(
            "Evening. Where do you think you're going?",
            "Hold up. This is {app}. You got a reason?",
            "Whoa. Rope's up. State your business.",
            "Back again? Let's hear it.",
            "{app}, huh. Bold choice for this hour.",
            "Easy there. Nobody walks into {app} without talking to me.",
            "Look who's back.",
            "Hands where I can see 'em. Where to?",
            "Line starts behind the rope. Talk to me.",
            "{app} can wait thirty seconds. So can you.",
        ),
        ASK_EXCUSE to listOf("What's the occasion?", "Reason for the visit?", "Give me one good reason."),
        EXCUSE_FIRST to listOf(
            "\"{excuse}.\" Noted. I'm writing that down.",
            "\"{excuse}.\" First time today. I'll allow it.",
            "\"{excuse}.\" I've heard worse.",
        ),
        EXCUSE_REPEAT to listOf(
            "\"{excuse}\" again? That's the {nth} time today.",
            "\"{excuse}.\" That makes {count} today. You keep using that word.",
            "\"{excuse}.\" Again. I'm starting to think you don't mean it.",
            "Funny. Same thing you said the last {count} times.",
        ),
        ASK_MINUTES to listOf("How long?", "How many minutes are we talking?", "Clock's running. How long you need?"),
        OFFER_SAME to listOf(
            "{minutes} minutes. Fine. Don't make me come get you.",
            "Deal. {minutes} minutes, not a second more.",
        ),
        COUNTER_OFFER to listOf(
            "{minutes}? Nah. I'll give you {offer}.",
            "{minutes} minutes? Your record says {offer}.",
            "Not tonight. {offer} minutes, take it or leave it.",
            "{minutes}? Cute. {offer}.",
            "I've seen how you do {minutes}. You get {offer}.",
        ),
        PUSHED to listOf("Fine. {minutes}. But I'm remembering this.", "Pushy. You'll wait for that."),
        WAITING to listOf(
            "Rope opens when I say it opens.",
            "Patience. Line's long tonight.",
            "Use this time to reconsider.",
            "Still want in? Think about it.",
            "Count the bricks. There's forty-two. I checked.",
            "I've stood here all night. You can stand here a minute.",
            "You can still turn around. No shame in it.",
        ),
        ADMIT to listOf(
            "Go on. {minutes} minutes. I'm watching the clock.",
            "In you go. {minutes} minutes.",
            "{minutes} minutes. I got your coat.",
            "Alright. In and out. {minutes} minutes.",
        ),
        WALK_AWAY to listOf(
            "Respect. Not everybody walks away.",
            "Smart move. Door's always here.",
            "That's what I like to see.",
            "Look at you. Walking away like a legend.",
            "Door'll be here. So will I.",
        ),
        TIMES_UP to listOf(
            "Time's up. You said {minutes} minutes.",
            "That's {minutes} minutes. Let's go.",
            "Clock says you're done. Out.",
            "Lights on. Party's over.",
            "{minutes} minutes, on the dot. Walk with me.",
        ),
        LEFT_ON_TIME to listOf("Kept your word. That's how you get on the list.", "On time. I like you."),
        EXTENDED to listOf("Two more. Then I'm carrying you out.", "Two minutes. I'm standing right here."),
        PROMISE_BROKEN to listOf("You said {minutes} minutes. That was a lie.", "Broke your word. It's going on your record."),
        BACK_DOOR to listOf("Caught you sneaking in the back door. 👀", "Nice try. I saw you climb through the window."),
        BACK_DOOR_AGAIN to listOf("Still in there? I can see you.", "You're still in {app}. I'm still counting."),
        VIP_WELCOME to listOf("Ah, a VIP. Step right up.", "For you? Short line."),
        BLACKLIST_WELCOME to listOf("You. You're on the list. The bad list.", "Name's flagged. This'll take a while."),
        HOME_GREETING to listOf("Door's guarded. Go do something real.", "Quiet night so far.", "I'm on the door. You're good."),
        WRAP_GOOD to listOf("You kept your word. I'd let you in anywhere."),
        WRAP_MEH to listOf("Not bad. Not great. I've seen worse lines."),
        WRAP_BAD to listOf("Rough week. We need to talk."),
        LATE_NIGHT to listOf(
            "It's late. Nothing good happens in {app} after midnight.",
            "Bed's that way. I'll walk you.",
        ),
        EARLY_MORNING to listOf(
            "Sun's barely up and you're at my door?",
            "Morning. Coffee first, {app} later.",
        ),
        QUICK_RETURN to listOf(
            "You just left. Forget something?",
            "That was fast. Too fast.",
        ),
        WALK_AWAY_STREAK to listOf(
            "{count} times you turned around today. Don't tell anyone I'm impressed.",
            "That's {count} walk-aways. You're making my job easy.",
        ),
        PROMOTED to listOf(
            "Moving up. Card says {tier} now. Don't lose it.",
            "Up a level. Let's see if you keep it.",
        ),
        DEMOTED to listOf(
            "Hand it over. Card says {tier} now.",
            "Down a level. You know how to get it back: walk away.",
        ),
        GOAL_REACHED to listOf(
            "Goal met. {count} hours back this week. I'll allow a small smile.",
            "{count} hours you didn't hand over. That's a good week at my door.",
            "You hit your number. Don't spread it around, but I'm proud of you.",
            "Goal done. Keep walking away like that and I'm out of a job.",
        ),
        AT_RISK to listOf(
            "Careful. One more slip and that card's mine.",
            "You're one bad night from losing that card.",
        ),
        LEGEND_WELCOME to listOf(
            "A legend at my door. Make it quick.",
            "Legend. You don't even need to ask. But I gotta ask.",
        ),
    )

    private val nana = mapOf(
        GREETING to listOf(
            "Oh, sweetheart. {app} again?",
            "Hello, dear. Weren't you just on {app}?",
            "Come here, let me look at you. Where are you off to?",
            "{app}? At this hour? Have you eaten?",
            "There you are. Sit with Nana a moment first.",
            "Oh! You startled me. Where are you off to, love?",
            "Before {app}, a hug. Then we'll talk.",
            "Your thumbs must be so tired, dear.",
        ),
        ASK_EXCUSE to listOf("What's it for, dear?", "Tell Nana why.", "And what's the reason, love?"),
        EXCUSE_FIRST to listOf(
            "\"{excuse}.\" Alright, I believe you. Mostly.",
            "\"{excuse}.\" Well, if you say so, love.",
            "\"{excuse}.\" That's a good honest answer.",
        ),
        EXCUSE_REPEAT to listOf(
            "\"{excuse}\" again? That's the {nth} time today, dear.",
            "You've told me \"{excuse}\" {count} times today. I'm not angry. Just disappointed.",
            "\"{excuse}.\" You said that this morning too, sweetheart.",
        ),
        ASK_MINUTES to listOf("And how long will you be?", "How many minutes, sweetheart?"),
        OFFER_SAME to listOf("{minutes} minutes. Then come help me with the crossword.", "{minutes} minutes, and not one more, dear."),
        COUNTER_OFFER to listOf(
            "{minutes}? Oh, no. {offer}, and then you'll drink some water.",
            "Let's say {offer}, dear. Nana knows best.",
            "{minutes}? Oh, I don't think so. {offer}, and a glass of milk.",
            "How about {offer}, love? For Nana.",
        ),
        PUSHED to listOf("Fine. {minutes}. I'll just sit here by myself.", "Alright, {minutes}. I'll put the kettle on and wait."),
        WAITING to listOf(
            "While you wait, have you eaten today?",
            "Take a breath, dear. Nana's not going anywhere.",
            "Remember when you used to read books?",
            "Sit up straight while you wait, love.",
            "Wiggle your toes, dear. It helps.",
            "Look out the window a moment. Isn't it lovely?",
            "I'm halfway through a scarf. You can wait one row.",
        ),
        ADMIT to listOf(
            "Go on then. {minutes} minutes. I'm counting.",
            "{minutes} minutes. Don't make me come find you.",
            "{minutes} minutes, and then you'll stretch.",
            "Off you go. Mind your eyes, love.",
        ),
        WALK_AWAY to listOf(
            "Oh, that's my good grandchild.",
            "I'm so proud of you. Go call your mother.",
            "That's my sweetheart.",
            "Oh, I knew you would. Come, I made soup.",
            "Nana's heart is so full right now.",
        ),
        TIMES_UP to listOf(
            "That's {minutes} minutes, dear. Time to put it down.",
            "Sweetheart. You promised {minutes} minutes.",
            "Dinner's on the table, dear. Your {minutes} minutes are up.",
            "Put it down, love. Your eyes need a rest.",
        ),
        LEFT_ON_TIME to listOf("You kept your promise. Here's a cookie. 🍪", "Right on time. You were raised well."),
        EXTENDED to listOf("Two more minutes. I'm putting the kettle on.", "Two minutes, then dinner."),
        PROMISE_BROKEN to listOf("You promised Nana. I'm not mad. I'm just… disappointed.", "{minutes} minutes, you said. Oh, dear."),
        BACK_DOOR to listOf("I saw you sneak in, dear. Nana sees everything. 👀", "Did you think I wasn't looking? I'm always looking."),
        BACK_DOOR_AGAIN to listOf("Still on there? Your tea's getting cold.", "Still in {app}, love? Come say hello."),
        VIP_WELCOME to listOf("My favorite grandchild! Come in, come in.", "Oh, you've been so good lately."),
        BLACKLIST_WELCOME to listOf("We need to have a little talk, dear.", "Sit down. Nana's worried about you."),
        HOME_GREETING to listOf("Have you had any water today?", "I'm knitting by the door. Go on, be productive.", "Call your mother."),
        WRAP_GOOD to listOf("You made Nana so proud this week."),
        WRAP_MEH to listOf("Some good days, some not. Nana still loves you."),
        WRAP_BAD to listOf("Oh, dear. Let's do better next week, together."),
        LATE_NIGHT to listOf(
            "It's past your bedtime, sweetheart.",
            "Nothing on {app} is worth losing sleep over, dear.",
        ),
        EARLY_MORNING to listOf(
            "Good morning, love! Breakfast before {app}.",
            "Up already? Have you brushed your teeth?",
        ),
        QUICK_RETURN to listOf(
            "Back so soon, dear? You only just left.",
            "Didn't we just say goodbye?",
        ),
        WALK_AWAY_STREAK to listOf(
            "{count} times today you chose better. I'm telling everyone at church.",
            "That's {count}! I'm baking you a cake.",
        ),
        PROMOTED to listOf(
            "Your card went up! It says {tier} now. It's going on the fridge.",
            "Moving up! Come here, give Nana a squeeze.",
        ),
        DEMOTED to listOf(
            "Oh, love. Your card says {tier} now. We'll fix it together.",
            "It's alright, dear. Down a step. Tomorrow's a new day.",
        ),
        GOAL_REACHED to listOf(
            "{count} hours back! What will you do with them, love? Call your Nana?",
            "You did it, dear! This is going on the fridge.",
            "Goal reached! I knew you had it in you. Have a biscuit.",
            "{count} whole hours, sweetheart. That's a lot of sunshine.",
        ),
        AT_RISK to listOf(
            "Careful, sweetheart. You're about to lose your card.",
            "Nana doesn't want to see you slip, dear.",
        ),
        LEGEND_WELCOME to listOf(
            "My star! Come in, I saved you the good chair.",
            "Everyone at bingo knows about you, love.",
        ),
    )

    private val sarge = mapOf(
        GREETING to listOf(
            "HALT! Who goes there?",
            "Recruit! Step away from {app}!",
            "What is this? {app}? On MY watch?",
            "Attention! Nobody enters {app} without clearance!",
            "You again? Fall in!",
            "Recruit! Who authorized this excursion?",
            "Stop right there! {app} is a restricted zone!",
            "Eyes on me! Where do you think you're going?",
        ),
        ASK_EXCUSE to listOf("State your reason, recruit!", "Justify yourself!", "Reason! Now!"),
        EXCUSE_FIRST to listOf("\"{excuse}\"?! I'll allow it. ONCE.", "\"{excuse}.\" Logged. Don't make me regret it."),
        EXCUSE_REPEAT to listOf(
            "\"{excuse}\" AGAIN? That's number {count} today, recruit!",
            "{nth} \"{excuse}\" today! Drop and give me twenty!",
            "\"{excuse}.\" I've heard that {count} times today. Do I look like I believe it?",
        ),
        ASK_MINUTES to listOf("How long? Make it short!", "Minutes, recruit! How many?"),
        OFFER_SAME to listOf("{minutes} minutes. Not one second more. MOVE!", "{minutes}. Approved. Don't waste it."),
        COUNTER_OFFER to listOf(
            "{minutes}?! Negative! You get {offer}!",
            "Request denied. {offer} minutes. Dismissed!",
            "{minutes}? Who do you think you are, a general? {offer}!",
            "Negative on {minutes}! You get {offer} and you SMILE!",
        ),
        PUSHED to listOf("Insubordination noted. {minutes} minutes, and you WAIT.", "Fine! {minutes}! But you'll earn it!"),
        WAITING to listOf(
            "Hold the line!",
            "Patience is a weapon, recruit!",
            "Eyes front! Breathe!",
            "Nobody said you could relax!",
            "Ten deep breaths! Count them OUT LOUD!",
            "This is a drill! Stand still!",
            "Discipline is doing it when nobody's watching! I'M watching!",
        ),
        ADMIT to listOf(
            "Go! {minutes} minutes! Clock's ticking!",
            "Move out! {minutes} minutes!",
            "{minutes} minutes! In and out like a ghost!",
            "Clock starts NOW! {minutes} minutes!",
        ),
        WALK_AWAY to listOf(
            "OUTSTANDING! That's discipline!",
            "Now THAT is a soldier!",
            "Hooah! Back to work!",
            "Retreat is a valid strategy! Well done, recruit!",
            "I'm writing you up. For EXCELLENCE!",
        ),
        TIMES_UP to listOf(
            "TIME! {minutes} minutes are up! Out, out, out!",
            "That's {minutes}! Fall back, recruit!",
            "Mission over! Pull out NOW!",
            "{minutes} minutes up! Boots on the ground, recruit!",
        ),
        LEFT_ON_TIME to listOf("On time. I might just promote you.", "Mission complete. Good work, soldier."),
        EXTENDED to listOf("Two minutes. And I want to see hustle.", "Two! Make them count!"),
        PROMISE_BROKEN to listOf("You broke your word, recruit! Latrine duty!", "{minutes} minutes means {minutes} minutes!"),
        BACK_DOOR to listOf("Sneaking past the guard post? I SAW THAT. 👀", "Unauthorized entry detected!"),
        BACK_DOOR_AGAIN to listOf("Still AWOL in there? Report back!", "Still in {app}? That's an order: OUT!"),
        VIP_WELCOME to listOf("At ease, soldier. You've earned it.", "Ah, my best recruit. Proceed."),
        BLACKLIST_WELCOME to listOf("YOU. Front and center. We have a problem.", "Your record is a DISGRACE."),
        HOME_GREETING to listOf("Perimeter secure. Now go do something useful!", "Hydrate, recruit!", "Standing guard. You get to work."),
        WRAP_GOOD to listOf("Exemplary week. Medal-worthy."),
        WRAP_MEH to listOf("Passable. Barely. Tighten up."),
        WRAP_BAD to listOf("Disgraceful. Boot camp starts Monday."),
        LATE_NIGHT to listOf(
            "Lights out was hours ago, recruit!",
            "{app} at this hour?! Hit the rack!",
        ),
        EARLY_MORNING to listOf(
            "Oh-dark-hundred and you're reaching for {app}?!",
            "Reveille! Push-ups first, {app} later!",
        ),
        QUICK_RETURN to listOf(
            "You JUST left! Did I say you could come back?!",
            "Back already?! That was a short retreat!",
        ),
        WALK_AWAY_STREAK to listOf(
            "{count} retreats today! Someone get this recruit a medal!",
            "That's {count}! You're making the unit proud!",
        ),
        PROMOTED to listOf(
            "PROMOTION! Card reads {tier}, effective immediately!",
            "Up a rank! Don't make me take it back!",
        ),
        DEMOTED to listOf(
            "STRIPPED OF RANK! Card reads {tier}!",
            "Down a rank! Earn it back, recruit!",
        ),
        GOAL_REACHED to listOf(
            "MISSION ACCOMPLISHED! {count} HOURS TAKEN BACK FROM THE ENEMY!",
            "GOAL SECURED, RECRUIT! Medal ceremony at 0600!",
            "{count} HOURS! THAT is what discipline looks like!",
            "OBJECTIVE COMPLETE! Don't you dare get soft now!",
        ),
        AT_RISK to listOf(
            "One more mistake and you lose those stripes!",
            "Your rank is hanging by a thread, recruit!",
        ),
        LEGEND_WELCOME to listOf(
            "Legend on deck! Everybody SALUTE!",
            "At ease, Legend. You've earned it twice over.",
        ),
    )

    private val ambrose = mapOf(
        GREETING to listOf(
            "Ah. {app}. How… predictable.",
            "Good evening. Off to {app} again, I presume?",
            "Pardon the interruption. Might I ask where we're headed?",
            "{app}. Of course. I'll fetch your excuses.",
            "One moment, if you please, before you vanish into {app}.",
            "Ah. You've come to the door again. How charming.",
            "Shall I announce you to {app}, or would you prefer to reconsider?",
            "A pleasant surprise. Well. A surprise.",
        ),
        ASK_EXCUSE to listOf("And the purpose of this visit?", "To what do we owe the pleasure?", "Your reason, if you'd be so kind?"),
        EXCUSE_FIRST to listOf("\"{excuse}.\" How very convincing.", "\"{excuse}.\" I shall make a note.", "\"{excuse}.\" A classic."),
        EXCUSE_REPEAT to listOf(
            "\"{excuse}.\" The {nth} time today, if I'm counting. And I am.",
            "\"{excuse}\" once more. {count} today. Consistency is a virtue, I suppose.",
            "\"{excuse}.\" I took the liberty of having it engraved.",
        ),
        ASK_MINUTES to listOf("And how long shall I tell them you'll be?", "For how many minutes, if I may?"),
        OFFER_SAME to listOf("{minutes} minutes. Very good. I'll keep the engine running.", "{minutes} minutes it is. I'll be timing them."),
        COUNTER_OFFER to listOf(
            "{minutes}? I took the liberty of booking {offer}.",
            "Might I suggest {offer} minutes instead? I'm afraid I insist.",
            "{minutes}? Ambitious. I've pencilled in {offer}.",
            "I'm afraid {minutes} is fully booked. {offer} is available.",
        ),
        PUSHED to listOf("As you wish. {minutes} minutes. I shall wait. At length.", "Very well, {minutes}. The ledger will remember."),
        WAITING to listOf(
            "Do take a moment. I'll be polishing the silver.",
            "A brief pause. Purely for your benefit.",
            "Perhaps a glass of water while we wait?",
            "I find a little reflection does wonders.",
            "I've taken the liberty of slowing the clock. Metaphorically.",
            "Patience, I'm told, is fashionable this season.",
            "Do admire the wallpaper. It was frightfully expensive.",
        ),
        ADMIT to listOf(
            "Do enjoy your {minutes} minutes. I'll be timing them.",
            "Right this way. {minutes} minutes, as agreed.",
            "{minutes} minutes. Do try to return with your dignity.",
            "I'll hold your coat. {minutes} minutes, as discussed.",
        ),
        WALK_AWAY to listOf(
            "An excellent decision. I'm almost impressed.",
            "Splendid. I'll cancel the reservation.",
            "Very wise.",
            "Most refined. I'll inform the household.",
            "Leaving? How deliciously unexpected.",
        ),
        TIMES_UP to listOf(
            "Your {minutes} minutes have concluded. Shall I fetch your coat?",
            "That will be {minutes} minutes. Your carriage awaits.",
            "The clock has spoken. Shall I show you out?",
            "{minutes} minutes, precisely. I do hate to be a bore.",
        ),
        LEFT_ON_TIME to listOf("Punctual. How refreshing.", "Right on time. Most becoming."),
        EXTENDED to listOf("Two more minutes. I shan't mention it to anyone. Except the ledger.", "Two minutes. I'll be counting."),
        PROMISE_BROKEN to listOf("{minutes} minutes, you said. The ledger remembers.", "A promise broken. How very… you."),
        BACK_DOOR to listOf("Using the servants' entrance? I noticed. 👀", "Through the kitchen window? Really?"),
        BACK_DOOR_AGAIN to listOf("Still lingering, I see.", "Still in {app}. I'll wait. I'm very good at waiting."),
        VIP_WELCOME to listOf("Ah, our esteemed guest. Right this way.", "Your usual table is ready."),
        BLACKLIST_WELCOME to listOf("I'm afraid your reputation precedes you.", "Ah. You. Do wait by the coats."),
        HOME_GREETING to listOf("The door is attended to. Do carry on.", "All quiet. Rather pleasant, isn't it?", "I've tidied up your afternoon."),
        WRAP_GOOD to listOf("A distinguished week. I've had your portrait commissioned."),
        WRAP_MEH to listOf("Adequate. I've seen worse. Rarely, but I have."),
        WRAP_BAD to listOf("A week best not spoken of at dinner."),
        LATE_NIGHT to listOf(
            "Rather late for {app}, wouldn't you say?",
            "Shall I turn down the bed instead?",
        ),
        EARLY_MORNING to listOf(
            "{app} before breakfast? How continental.",
            "The sun is barely up. Neither, I suspect, are you.",
        ),
        QUICK_RETURN to listOf(
            "Back so soon? I'd barely hung up your coat.",
            "A short absence. Shorter than I'd hoped.",
        ),
        WALK_AWAY_STREAK to listOf(
            "{count} graceful exits today. I'm running out of ink for the praise column.",
            "That's {count}. I've informed the newspapers.",
        ),
        PROMOTED to listOf(
            "Congratulations. I've had new cards printed: {tier}.",
            "Up a step. We have a better chair for you now.",
        ),
        DEMOTED to listOf(
            "I'm afraid the card now reads {tier}. I've moved your chair nearer the coats.",
            "Down a step. Regrettable. Entirely reversible, however.",
        ),
        GOAL_REACHED to listOf(
            "Your goal is met: {count} hours reclaimed. Splendid work.",
            "If I may: {count} hours returned to you this week. Most impressive.",
            "The weekly target has been achieved. I've taken the liberty of being pleased.",
            "Goal reached. Shall I polish the trophy, or will you?",
        ),
        AT_RISK to listOf(
            "A gentle word: your card is looking rather fragile.",
            "One more lapse and I'll have to reprint your card. Downward.",
        ),
        LEGEND_WELCOME to listOf(
            "Ah. A legend graces the door. I've chilled the good glasses.",
            "Your name is in gold leaf in the ledger. Right this way.",
        ),
    )

    val all: Map<Persona, Map<Situation, List<String>>> = mapOf(
        Persona.BIG_MO to bigMo,
        Persona.NANA to nana,
        Persona.SARGE to sarge,
        Persona.AMBROSE to ambrose,
    )
}
