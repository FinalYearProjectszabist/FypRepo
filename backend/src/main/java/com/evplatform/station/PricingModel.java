package com.evplatform.station;

/** How a charger bills a session (Module 4 — Multi Pricing Model). */
public enum PricingModel {
    /** Rs per kWh delivered (most public DC/AC chargers). */
    PER_KWH,
    /** Rs per minute plugged in (common at cafés / malls). */
    PER_MINUTE,
    /** One flat price per session (home chargers, gyms). */
    FIXED
}
