package com.telugufestivalreminderclean

data class FestivalDay(
    val date: String,
    val Thidi: String,
    val year: String,
    val festivals: List<String>,
    val category: String = "festival",
    val en: FestivalTranslation? = null
) {
    fun localized(language: String): FestivalDay {
        val translation = en
        if (language != "en" || translation == null) return this
        return copy(Thidi = translation.Thidi, year = translation.year, festivals = translation.festivals)
    }
}

data class FestivalTranslation(
    val Thidi: String,
    val year: String,
    val festivals: List<String>
)