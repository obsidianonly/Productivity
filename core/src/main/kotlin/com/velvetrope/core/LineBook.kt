package com.velvetrope.core

import kotlin.random.Random

enum class Situation {
    GREETING, ASK_EXCUSE, EXCUSE_FIRST, EXCUSE_REPEAT, ASK_MINUTES,
    OFFER_SAME, COUNTER_OFFER, PUSHED, WAITING, ADMIT, WALK_AWAY,
    TIMES_UP, LEFT_ON_TIME, EXTENDED, PROMISE_BROKEN, BACK_DOOR, BACK_DOOR_AGAIN,
    VIP_WELCOME, BLACKLIST_WELCOME, HOME_GREETING, WRAP_GOOD, WRAP_MEH, WRAP_BAD,
    LEGEND_WELCOME, LATE_NIGHT, EARLY_MORNING, QUICK_RETURN, WALK_AWAY_STREAK, AT_RISK, PROMOTED, DEMOTED,
    GOAL_REACHED, OVER_LIMIT, LOCKED_DOWN,
}

/** Values a line template can mention. `{nth}` is the ordinal of [count]. */
data class LineVars(
    val app: String = "",
    val excuse: String = "",
    val count: Int = 0,
    val minutes: Int = 0,
    val offer: Int = 0,
    val tier: String = "",
)

data class PickedLine(val index: Int, val text: String)

object LineBook {
    fun lines(persona: Persona, situation: Situation): List<String> =
        Scripts.all.getValue(persona).getValue(situation)

    fun render(template: String, vars: LineVars): String = template
        .replace("{app}", vars.app)
        .replace("{excuse}", vars.excuse)
        .replace("{count}", vars.count.toString())
        .replace("{nth}", ordinal(vars.count))
        .replace("{minutes}", vars.minutes.toString())
        .replace("{offer}", vars.offer.toString())
        .replace("{tier}", vars.tier)

    /** A random line for the moment, never the one at index [avoid] (the last one shown). */
    fun pick(persona: Persona, situation: Situation, vars: LineVars, random: Random, avoid: Int? = null): PickedLine {
        val lines = lines(persona, situation)
        val choices = lines.indices.filter { it != avoid }.ifEmpty { lines.indices.toList() }
        val index = choices[random.nextInt(choices.size)]
        return PickedLine(index, render(lines[index], vars))
    }
}

fun ordinal(n: Int): String {
    val suffix = if (n % 100 in 11..13) "th" else when (n % 10) {
        1 -> "st"
        2 -> "nd"
        3 -> "rd"
        else -> "th"
    }
    return "$n$suffix"
}
