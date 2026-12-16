package com.evplatform.booking;

import static org.assertj.core.api.Assertions.assertThat;

import com.evplatform.booking.ChargerTimeline.Busy;
import com.evplatform.booking.ChargerTimeline.BusyKind;
import com.evplatform.station.Charger;
import com.evplatform.station.ChargerStatus;
import com.evplatform.vehicle.ConnectorType;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class ChargerTimelineTest {

    private static LocalDateTime at(String hhmm) {
        return LocalDateTime.parse("2026-10-16T" + hhmm);
    }

    private static ChargerTimeline timeline(ChargerStatus status) {
        ChargerTimeline t = new ChargerTimeline(new Charger("Bay 1", ConnectorType.CCS2, BigDecimal.TEN, BigDecimal.TEN, status));
        t.add(new Busy(at("10:00"), at("10:30"), BusyKind.BOOKED, 1L, 1L));
        t.add(new Busy(at("10:30"), at("11:00"), BusyKind.BOOKED, 2L, 2L));   // back to back
        t.add(new Busy(at("11:20"), at("12:00"), BusyKind.BOOKED, 3L, 3L));
        return t;
    }

    @Test
    void freeWindowsAndGaps() {
        ChargerTimeline t = timeline(ChargerStatus.AVAILABLE);
        assertThat(t.isFree(at("09:00"), at("10:00"))).isTrue();          // ends exactly when the booking starts
        assertThat(t.isFree(at("09:45"), at("10:15"))).isFalse();
        assertThat(t.busyUntil(at("10:10"))).isEqualTo(at("11:00"));      // joins back-to-back bookings
        assertThat(t.nextGap(at("10:10"), 15)).isEqualTo(at("11:00"));    // 20-min gap is enough for 15
        assertThat(t.nextGap(at("10:10"), 30)).isEqualTo(at("12:00"));    // … but not for 30
        assertThat(t.nextBusyAfter(at("11:05"))).contains(at("11:20"));
        assertThat(t.busyAt(at("11:30")).map(Busy::bookingId)).contains(3L);
    }

    @Test
    void outOfServiceIsNeverFree() {
        assertThat(timeline(ChargerStatus.OUT_OF_SERVICE).isFree(at("06:00"), at("07:00"))).isFalse();
        assertThat(BookingRules.roundUp(27)).isEqualTo(30);
        assertThat(BookingRules.roundUp(1)).isEqualTo(15);
        assertThat(BookingRules.roundUp(311)).isEqualTo(315);
        assertThat(BookingRules.roundUp(5000)).isEqualTo(BookingRules.MAX_SESSION);
    }
}
