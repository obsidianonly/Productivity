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
        ),
        PUSHED to listOf("Fine. {minutes}. But I'm remembering this.", "Pushy. You'll wait for that."),
        WAITING to listOf(
            "Rope opens when I say it opens.",
            "Patience. Line's long tonight.",
            "Use this time to reconsider.",
            "Still want in? Think about it.",
        ),
        ADMIT to listOf("Go on. {minutes} minutes. I'm watching the clock.", "In you go. {minutes} minutes."),
        WALK_AWAY to listOf(
            "Respect. Not everybody walks away.",
            "Smart move. Door's always here.",
            "That's what I like to see.",
        ),
        TIMES_UP to listOf("Time's up. You said {minutes} minutes.", "That's {minutes} minutes. Let's go.", "Clock says you're done. Out."),
        LEFT_ON_TIME to listOf("Kept your word. That's how you get on the list.", "On time. I like you."),
        EXTENDED to listOf("Two more. Then I'm carrying you out.", "Two minutes. I'm standing right here."),
        PROMISE_BROKEN to listOf("You said {minutes} minutes. That was a lie.", "Broke your word. It's going on your record."),
        BACK_DOOR to listOf("Caught you sneaking in the back door. 👀", "Nice try. I saw you climb through the window."),
        BACK_DOOR_AGAIN to listOf("Still in there? I can see you.", "You're still in {app}. I'm still counting."),
        SHIFT_START to listOf("Shift's starting. Wrap up {app}, door closes in 5.", "I'm on. Five minutes to finish in {app}."),
        VIP_WELCOME to listOf("Ah, a VIP. Step right up.", "For you? Short line."),
        BLACKLIST_WELCOME to listOf("You. You're on the list. The bad list.", "Name's flagged. This'll take a while."),
        HOME_GREETING to listOf("Door's guarded. Go do something real.", "Quiet night so far.", "I'm on the door. You're good."),
        WRAP_GOOD to listOf("You kept your word. I'd let you in anywhere."),
        WRAP_MEH to listOf("Not bad. Not great. I've seen worse lines."),
        WRAP_BAD to listOf("Rough week. We need to talk."),
    )

    private val nana = mapOf(
        GREETING to listOf(
            "Oh, sweetheart. {app} again?",
            "Hello, dear. Weren't you just on {app}?",
            "Come here, let me look at you. Where are you off to?",
            "{app}? At this hour? Have you eaten?",
            "There you are. Sit with Nana a moment first.",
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
        ),
        PUSHED to listOf("Fine. {minutes}. I'll just sit here by myself.", "Alright, {minutes}. I'll put the kettle on and wait."),
        WAITING to listOf(
            "While you wait, have you eaten today?",
            "Take a breath, dear. Nana's not going anywhere.",
            "Remember when you used to read books?",
            "Sit up straight while you wait, love.",
        ),
        ADMIT to listOf("Go on then. {minutes} minutes. I'm counting.", "{minutes} minutes. Don't make me come find you."),
        WALK_AWAY to listOf("Oh, that's my good grandchild.", "I'm so proud of you. Go call your mother.", "That's my sweetheart."),
        TIMES_UP to listOf("That's {minutes} minutes, dear. Time to put it down.", "Sweetheart. You promised {minutes} minutes."),
        LEFT_ON_TIME to listOf("You kept your promise. Here's a cookie. 🍪", "Right on time. You were raised well."),
        EXTENDED to listOf("Two more minutes. I'm putting the kettle on.", "Two minutes, then dinner."),
        PROMISE_BROKEN to listOf("You promised Nana. I'm not mad. I'm just… disappointed.", "{minutes} minutes, you said. Oh, dear."),
        BACK_DOOR to listOf("I saw you sneak in, dear. Nana sees everything. 👀", "Did you think I wasn't looking? I'm always looking."),
        BACK_DOOR_AGAIN to listOf("Still on there? Your tea's getting cold.", "Still in {app}, love? Come say hello."),
        SHIFT_START to listOf("I'm back on duty, dear. Finish up in {app}, five minutes.", "Time to wind down {app}, love. Five more minutes."),
        VIP_WELCOME to listOf("My favorite grandchild! Come in, come in.", "Oh, you've been so good lately."),
        BLACKLIST_WELCOME to listOf("We need to have a little talk, dear.", "Sit down. Nana's worried about you."),
        HOME_GREETING to listOf("Have you had any water today?", "I'm knitting by the door. Go on, be productive.", "Call your mother."),
        WRAP_GOOD to listOf("You made Nana so proud this week."),
        WRAP_MEH to listOf("Some good days, some not. Nana still loves you."),
        WRAP_BAD to listOf("Oh, dear. Let's do better next week, together."),
    )

    private val sarge = mapOf(
        GREETING to listOf(
            "HALT! Who goes there?",
            "Recruit! Step away from {app}!",
            "What is this? {app}? On MY watch?",
            "Attention! Nobody enters {app} without clearance!",
            "You again? Fall in!",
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
        COUNTER_OFFER to listOf("{minutes}?! Negative! You get {offer}!", "Request denied. {offer} minutes. Dismissed!"),
        PUSHED to listOf("Insubordination noted. {minutes} minutes, and you WAIT.", "Fine! {minutes}! But you'll earn it!"),
        WAITING to listOf("Hold the line!", "Patience is a weapon, recruit!", "Eyes front! Breathe!", "Nobody said you could relax!"),
        ADMIT to listOf("Go! {minutes} minutes! Clock's ticking!", "Move out! {minutes} minutes!"),
        WALK_AWAY to listOf("OUTSTANDING! That's discipline!", "Now THAT is a soldier!", "Hooah! Back to work!"),
        TIMES_UP to listOf("TIME! {minutes} minutes are up! Out, out, out!", "That's {minutes}! Fall back, recruit!"),
        LEFT_ON_TIME to listOf("On time. I might just promote you.", "Mission complete. Good work, soldier."),
        EXTENDED to listOf("Two minutes. And I want to see hustle.", "Two! Make them count!"),
        PROMISE_BROKEN to listOf("You broke your word, recruit! Latrine duty!", "{minutes} minutes means {minutes} minutes!"),
        BACK_DOOR to listOf("Sneaking past the guard post? I SAW THAT. 👀", "Unauthorized entry detected!"),
        BACK_DOOR_AGAIN to listOf("Still AWOL in there? Report back!", "Still in {app}? That's an order: OUT!"),
        SHIFT_START to listOf("SHIFT STARTS NOW! Five minutes to clear out of {app}!", "On duty! You have five minutes in {app}. Move it!"),
        VIP_WELCOME to listOf("At ease, soldier. You've earned it.", "Ah, my best recruit. Proceed."),
        BLACKLIST_WELCOME to listOf("YOU. Front and center. We have a problem.", "Your record is a DISGRACE."),
        HOME_GREETING to listOf("Perimeter secure. Now go do something useful!", "Hydrate, recruit!", "Standing guard. You get to work."),
        WRAP_GOOD to listOf("Exemplary week. Medal-worthy."),
        WRAP_MEH to listOf("Passable. Barely. Tighten up."),
        WRAP_BAD to listOf("Disgraceful. Boot camp starts Monday."),
    )

    private val ambrose = mapOf(
        GREETING to listOf(
            "Ah. {app}. How… predictable.",
            "Good evening. Off to {app} again, I presume?",
            "Pardon the interruption. Might I ask where we're headed?",
            "{app}. Of course. I'll fetch your excuses.",
            "One moment, if you please, before you vanish into {app}.",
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
        ),
        PUSHED to listOf("As you wish. {minutes} minutes. I shall wait. At length.", "Very well, {minutes}. The ledger will remember."),
        WAITING to listOf(
            "Do take a moment. I'll be polishing the silver.",
            "A brief pause. Purely for your benefit.",
            "Perhaps a glass of water while we wait?",
            "I find a little reflection does wonders.",
        ),
        ADMIT to listOf("Do enjoy your {minutes} minutes. I'll be timing them.", "Right this way. {minutes} minutes, as agreed."),
        WALK_AWAY to listOf("An excellent decision. I'm almost impressed.", "Splendid. I'll cancel the reservation.", "Very wise."),
        TIMES_UP to listOf("Your {minutes} minutes have concluded. Shall I fetch your coat?", "That will be {minutes} minutes. Your carriage awaits."),
        LEFT_ON_TIME to listOf("Punctual. How refreshing.", "Right on time. Most becoming."),
        EXTENDED to listOf("Two more minutes. I shan't mention it to anyone. Except the ledger.", "Two minutes. I'll be counting."),
        PROMISE_BROKEN to listOf("{minutes} minutes, you said. The ledger remembers.", "A promise broken. How very… you."),
        BACK_DOOR to listOf("Using the servants' entrance? I noticed. 👀", "Through the kitchen window? Really?"),
        BACK_DOOR_AGAIN to listOf("Still lingering, I see.", "Still in {app}. I'll wait. I'm very good at waiting."),
        SHIFT_START to listOf("My shift begins. Kindly conclude {app} within five minutes.", "I'm on duty now. Five minutes in {app}, if you'd be so kind."),
        VIP_WELCOME to listOf("Ah, our esteemed guest. Right this way.", "Your usual table is ready."),
        BLACKLIST_WELCOME to listOf("I'm afraid your reputation precedes you.", "Ah. You. Do wait by the coats."),
        HOME_GREETING to listOf("The door is attended to. Do carry on.", "All quiet. Rather pleasant, isn't it?", "I've tidied up your afternoon."),
        WRAP_GOOD to listOf("A distinguished week. I've had your portrait commissioned."),
        WRAP_MEH to listOf("Adequate. I've seen worse. Rarely, but I have."),
        WRAP_BAD to listOf("A week best not spoken of at dinner."),
    )

    val all: Map<Persona, Map<Situation, List<String>>> = mapOf(
        Persona.BIG_MO to bigMo,
        Persona.NANA to nana,
        Persona.SARGE to sarge,
        Persona.AMBROSE to ambrose,
    )
}
