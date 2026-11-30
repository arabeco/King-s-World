package com.kingsworld.app;

final class CouncilAdsRegistration {
    static void register(MainActivity activity) {
        activity.registerPlugin(CouncilTestAdPlugin.class);
    }
}
