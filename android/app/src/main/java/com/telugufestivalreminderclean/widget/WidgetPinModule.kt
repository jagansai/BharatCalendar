package com.telugufestivalreminderclean.widget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.telugufestivalreminderclean.FestivalWidgetProvider
import com.telugufestivalreminderclean.WidgetUtils

class WidgetPinModule(private val reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    override fun getName(): String = "WidgetPin"

    @ReactMethod
    fun getPreferences(promise: Promise) {
        try {
            val settings = Arguments.createMap()
            settings.putString("language", WidgetUtils.language(reactContext))
            settings.putString("widgetFontSize", WidgetUtils.fontSize(reactContext))
            promise.resolve(settings)
        } catch (e: Exception) {
            promise.reject("E_WIDGET_SETTINGS", e)
        }
    }

    @ReactMethod
    fun setPreferences(language: String, fontSize: String, promise: Promise) {
        try {
            require(language == "te" || language == "en") { "Invalid language" }
            require(fontSize in listOf("normal", "large", "extraLarge")) { "Invalid widget font size" }
            val saved = reactContext.getSharedPreferences(WidgetUtils.PREFERENCES, Context.MODE_PRIVATE)
                .edit()
                .putString(WidgetUtils.LANGUAGE, language)
                .putString(WidgetUtils.FONT_SIZE, fontSize)
                .commit()
            check(saved) { "Could not save widget settings" }

            val manager = AppWidgetManager.getInstance(reactContext)
            val provider = ComponentName(reactContext, FestivalWidgetProvider::class.java)
            val widgetIds = manager.getAppWidgetIds(provider)
            if (widgetIds.isNotEmpty()) {
                val intent = Intent(reactContext, FestivalWidgetProvider::class.java)
                    .setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                    .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, widgetIds)
                reactContext.sendBroadcast(intent)
            }
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("E_WIDGET_SETTINGS", e)
        }
    }

    @ReactMethod
    fun isPinSupported(promise: Promise) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
                promise.resolve(false)
                return
            }
            val mgr = AppWidgetManager.getInstance(reactContext)
            promise.resolve(mgr.isRequestPinAppWidgetSupported)
        } catch (e: Exception) {
            promise.reject("E_PIN_SUPPORTED", e)
        }
    }

    @ReactMethod
    fun requestPin(promise: Promise) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
                promise.resolve(false)
                return
            }
            val mgr = AppWidgetManager.getInstance(reactContext)
            if (!mgr.isRequestPinAppWidgetSupported) {
                promise.resolve(false)
                return
            }
            val provider = ComponentName(reactContext, FestivalWidgetProvider::class.java)
            val ok = mgr.requestPinAppWidget(provider, null, null)
            promise.resolve(ok)
        } catch (e: Exception) {
            promise.reject("E_PIN_REQUEST", e)
        }
    }
}
