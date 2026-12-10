package com.velvetrope.app.ui.research

/** The three shelves of the research library, in reading order. */
enum class StudyGroup(val title: String) {
    TIME("Where the time goes"),
    HABIT("Why we keep opening"),
    HELPS("What actually helps"),
}

/**
 * The studies behind the Bouncer, in plain words. Figures are checked against the papers;
 * where a number only appeared in a press release it is left out.
 */
enum class Study(
    val group: StudyGroup,
    val headline: String,
    val authors: String,
    val venue: String,
    val year: Int,
    /** What they found, in two or three plain sentences. */
    val found: String,
    /** How the Bouncer puts it to work. */
    val atDoor: String,
    val citation: String,
    /** One line for the "From the research" slip. */
    val slip: String,
) {
    WORLD(
        StudyGroup.TIME,
        headline = "2h 21m a day on social media",
        authors = "DataReportal",
        venue = "Global Overview",
        year = 2025,
        found = "Across internet users worldwide, the average day includes 2 hours 21 minutes on social media. " +
            "That adds up to about 36 days a year.",
        atDoor = "The time back on The Tab is measured against this kind of drain.",
        citation = "DataReportal, We Are Social & Meltwater. Digital 2025: Global Overview Report. 2025. Figure via Statista.",
        slip = "The average person spends 2h 21m a day on social media.",
    ),
    GUESSES(
        StudyGroup.TIME,
        headline = "Our guesses don't match the phone",
        authors = "Andrews et al.",
        venue = "PLOS ONE",
        year = 2015,
        found = "Researchers logged 23 young adults' phones for two weeks and compared the logs with what each person guessed. " +
            "Their guesses of how often they used the phone did not line up with the real count.",
        atDoor = "That's why the Bouncer counts for you instead of asking.",
        citation = "Andrews S, Ellis DA, Shaw H, Piwek L. Beyond self-report: tools to compare estimated and real-world " +
            "smartphone use. PLOS ONE 10(10): e0139004. 2015.",
        slip = "People's guesses about their own phone use miss the real count. So we count for you.",
    ),
    CHECKING(
        StudyGroup.HABIT,
        headline = "Checking is a habit, not a choice",
        authors = "Oulasvirta et al.",
        venue = "Pers. Ubiquit. Comput.",
        year = 2012,
        found = "A lot of phone use is \"checking\": brief, repeated looks at content one tap away. " +
            "Checks are set off by a few situations, like boredom or the commute, and may add up to more use overall. " +
            "People found the habit more annoying than addictive.",
        atDoor = "Asking for a reason breaks the one-quick-look reflex.",
        citation = "Oulasvirta A, Rattenbury T, Ma L, Raita E. Habits make smartphone use more pervasive. " +
            "Personal and Ubiquitous Computing 16: 105–114. 2012.",
        slip = "Many phone checks are quick habits set off by a cue, not a decision.",
    ),
    EMPTY(
        StudyGroup.HABIT,
        headline = "Scrolling out of habit feels empty",
        authors = "Lukoff et al.",
        venue = "ACM IMWUT",
        year = 2018,
        found = "45 people, 86,402 app sessions over two weeks. Use out of habit to pass the time, entertainment and " +
            "passive social media felt the least meaningful, and habit-driven use left people feeling less in control.",
        atDoor = "Picking an excuse turns a habit back into a choice.",
        citation = "Lukoff K, Yu C, Kientz J, Hiniker A. What makes smartphone use meaningful or meaningless? " +
            "Proc. ACM Interact. Mob. Wearable Ubiquitous Technol. 2(1): 22. 2018.",
        slip = "Scrolling out of habit felt the least meaningful.",
    ),
    PAUSE(
        StudyGroup.HELPS,
        headline = "A short pause cuts app opens by 57%",
        authors = "Grüning et al.",
        venue = "PNAS",
        year = 2023,
        found = "280 people, six weeks. A short pause before a chosen app opened, with an easy way out, cut how often " +
            "they opened it by 57%. In 36% of attempts they closed the app during the pause. " +
            "(The lead author works with the app one sec.)",
        atDoor = "That's the rope: a wait, and a big Walk away button.",
        citation = "Grüning DJ, Riedel F, Lorenz-Spreen P. Directing smartphone use through the self-nudge app one sec. " +
            "PNAS 120(8): e2213114120. 2023.",
        slip = "A pause with an easy way out cut app opens by 57%.",
    ),
    ;

    /** "Grüning et al. · PNAS · 2023" */
    val cite: String get() = "$authors · $venue · $year"

    /** "Grüning et al. · 2023", for tight spots. */
    val shortCite: String get() = "$authors · $year"
}
