package com.velvetrope.app.ui.gate

import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.ImageBitmap
import com.velvetrope.core.Excuse
import com.velvetrope.core.Persona
import com.velvetrope.core.Tier
import com.velvetrope.core.TrustEvent

enum class GateStep { EXCUSE, MINUTES, OFFER, WAITING, ADMITTED, WALKED_AWAY, TIMES_UP, LEFT }

@Immutable
data class ExcuseChoice(val excuse: Excuse, val todayCount: Int, val saved: Boolean = false)

/** Everything the gate screen shows. The screen itself holds no logic. */
@Immutable
data class GateUi(
    val persona: Persona,
    val appLabel: String,
    val appIcon: ImageBitmap? = null,
    val tier: Tier = Tier.REGULAR,
    val step: GateStep = GateStep.EXCUSE,
    /** What the bouncer is saying right now. */
    val line: String = "",
    /** The question above the choices, in the bouncer's voice. */
    val prompt: String = "",
    val excuses: List<ExcuseChoice> = emptyList(),
    val excuse: Excuse? = null,
    val requested: Int = 0,
    val offer: Int = 0,
    val waitTotal: Int = 0,
    val waitLeft: Int = 0,
    val ticketMinutes: Int = 0,
    val validUntil: String = "",
    val serial: String = "",
    val trustDelta: Int = 0,
    /** Trust a walk-away would earn now (0 once the daily cap is reached). */
    val walkAwayReward: Int = TrustEvent.WALKED_AWAY.delta,
    /** Going in now would be one visit too many today, so it costs trust. */
    val busyVisit: Boolean = false,
    val walkAwaysToday: Int = 0,
    val entriesToday: Int = 0,
    val promisedMinutes: Int = 0,
    val promisedExcuse: String? = null,
    val graceTotal: Int = 60,
    val graceLeft: Int = 0,
    val canExtend: Boolean = true,
    val keptWord: Boolean = false,
    /** Set when a new excuse pushed an old one out of the Excuse Book. */
    val bookNote: String? = null,
)

interface GateActions {
    fun pickExcuse(excuse: Excuse)
    fun pickMinutes(minutes: Int)
    fun acceptOffer()
    fun push()
    fun walkAway()
    fun leaveNow()
    fun extend()
    fun done()

    object None : GateActions {
        override fun pickExcuse(excuse: Excuse) = Unit
        override fun pickMinutes(minutes: Int) = Unit
        override fun acceptOffer() = Unit
        override fun push() = Unit
        override fun walkAway() = Unit
        override fun leaveNow() = Unit
        override fun extend() = Unit
        override fun done() = Unit
    }
}
