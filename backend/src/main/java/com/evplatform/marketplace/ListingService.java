package com.evplatform.marketplace;

import com.evplatform.booking.Booking;
import com.evplatform.booking.BookingRepository;
import com.evplatform.booking.BookingStatus;
import com.evplatform.booking.QueueRepository;
import com.evplatform.common.ApiException;
import com.evplatform.cost.CostCalculator;
import com.evplatform.marketplace.dto.MarketplaceDtos.BlockDateRequest;
import com.evplatform.marketplace.dto.MarketplaceDtos.CalendarBooking;
import com.evplatform.marketplace.dto.MarketplaceDtos.CalendarDay;
import com.evplatform.marketplace.dto.MarketplaceDtos.CalendarResponse;
import com.evplatform.marketplace.dto.MarketplaceDtos.ChargerInput;
import com.evplatform.marketplace.dto.MarketplaceDtos.HostCharger;
import com.evplatform.marketplace.dto.MarketplaceDtos.HoursResponse;
import com.evplatform.marketplace.dto.MarketplaceDtos.HoursWindow;
import com.evplatform.marketplace.dto.MarketplaceDtos.ListingList;
import com.evplatform.marketplace.dto.MarketplaceDtos.ListingRequest;
import com.evplatform.marketplace.dto.MarketplaceDtos.ListingResponse;
import com.evplatform.station.BlockedDate;
import com.evplatform.station.Charger;
import com.evplatform.station.ChargerStatus;
import com.evplatform.station.Facility;
import com.evplatform.station.PricingModel;
import com.evplatform.station.Station;
import com.evplatform.station.StationCategory;
import com.evplatform.station.StationRepository;
import com.evplatform.station.StationStatus;
import com.evplatform.station.WeeklyHours;
import com.evplatform.user.User;
import com.evplatform.user.UserRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Module 6 — Home Owner Charger Listing, Home Charger Pricing Set and Availability Calendar.
 * Hosts list their chargers, set prices and opening hours, and block days. Everything here is checked
 * against the signed-in host — other hosts' listings are "not found".
 */
@Service
public class ListingService {

    /** Default hours of a new listing: every day 08:00–22:00. */
    static final LocalTime DEFAULT_OPEN = LocalTime.of(8, 0);
    static final LocalTime DEFAULT_CLOSE = LocalTime.of(22, 0);
    static final LocalTime END_OF_DAY = LocalTime.of(23, 59);
    static final int MAX_WINDOWS_PER_DAY = 3;
    static final int MAX_HOME_CHARGERS = 2;
    static final BigDecimal MAX_HOME_KW = new BigDecimal("22");
    static final int BLOCK_DAYS_AHEAD = 180;

    private static final Set<BookingStatus> ACTIVE = EnumSet.of(BookingStatus.CONFIRMED, BookingStatus.CHARGING);

    private final StationRepository stations;
    private final BookingRepository bookings;
    private final QueueRepository queue;
    private final UserRepository users;
    private final HostService hosts;
    private final Clock clock;

    public ListingService(StationRepository stations, BookingRepository bookings, QueueRepository queue,
                          UserRepository users, HostService hosts, Clock clock) {
        this.stations = stations;
        this.bookings = bookings;
        this.queue = queue;
        this.users = users;
        this.hosts = hosts;
        this.clock = clock;
    }

    // ---------- listings ----------

    @Transactional(readOnly = true)
    public ListingList list(Long ownerId) {
        List<Station> mine = stations.findByOwnerWithDetails(ownerId);
        Map<Long, List<Booking>> byStation = bookings.findByStationOwnerId(ownerId).stream()
                .collect(Collectors.groupingBy(b -> b.getStation().getId()));
        LocalDateTime now = LocalDateTime.now(clock);
        List<ListingResponse> list = mine.stream()
                .map(s -> toResponse(s, byStation.getOrDefault(s.getId(), List.of()), now)).toList();
        int reviews = mine.stream().mapToInt(Station::getReviewCount).sum();
        BigDecimal avg = reviews == 0 ? BigDecimal.ZERO
                : mine.stream().map(s -> s.getRating().multiply(BigDecimal.valueOf(s.getReviewCount())))
                        .reduce(BigDecimal.ZERO, BigDecimal::add)
                        .divide(BigDecimal.valueOf(reviews), 1, RoundingMode.HALF_UP);
        return new ListingList(list, list.stream().mapToInt(ListingResponse::upcomingBookings).sum(),
                list.stream().mapToInt(ListingResponse::completedSessions).sum(),
                list.stream().map(ListingResponse::earnings).reduce(BigDecimal.ZERO, BigDecimal::add), avg);
    }

    @Transactional(readOnly = true)
    public ListingResponse get(Long ownerId, Long id) {
        Station s = own(ownerId, id);
        return toResponse(s, bookings.findByStationOwnerId(ownerId).stream()
                .filter(b -> b.getStation().getId().equals(id)).toList(), LocalDateTime.now(clock));
    }

    @Transactional
    public ListingResponse create(Long ownerId, ListingRequest req) {
        HostProfile profile = hosts.require(ownerId);
        User owner = users.getReferenceById(ownerId);
        Station s = new Station();
        s.setOwner(owner);
        s.setCategory(profile.getHostType() == HostType.BUSINESS ? StationCategory.BUSINESS : StationCategory.HOME);
        s.setStatus(StationStatus.OPERATIONAL);
        s.setVerificationStatus(profile.getStatus() == VerificationStatus.VERIFIED
                ? VerificationStatus.VERIFIED : VerificationStatus.PENDING);
        s.setListed(true);
        s.setRating(BigDecimal.ZERO);
        // Simple hours mirror the default calendar (used by older screens).
        s.setOpensAt(DEFAULT_OPEN);
        s.setClosesAt(DEFAULT_CLOSE);
        for (DayOfWeek d : DayOfWeek.values()) {
            s.getWeeklyHours().add(new WeeklyHours(d, DEFAULT_OPEN, DEFAULT_CLOSE));
        }
        apply(s, req, profile);
        stations.save(s);
        return toResponse(s, List.of(), LocalDateTime.now(clock));
    }

    @Transactional
    public ListingResponse update(Long ownerId, Long id, ListingRequest req) {
        HostProfile profile = hosts.require(ownerId);
        Station s = own(ownerId, id);
        apply(s, req, profile);
        return get(ownerId, id);
    }

    @Transactional
    public ListingResponse setListed(Long ownerId, Long id, boolean listed) {
        Station s = own(ownerId, id);
        s.setListed(listed);
        return get(ownerId, id);
    }

    @Transactional
    public void delete(Long ownerId, Long id) {
        Station s = own(ownerId, id);
        if (s.getChargers().stream().anyMatch(c -> bookings.existsByChargerId(c.getId()))) {
            throw new ApiException(HttpStatus.CONFLICT, "HAS_BOOKINGS",
                    "This listing has booking history — pause it instead of deleting");
        }
        stations.delete(s);
    }

    /** Copies the request onto the station: details, facilities, peak window and the chargers (pricing set). */
    private void apply(Station s, ListingRequest req, HostProfile profile) {
        s.setName(req.name().trim());
        s.setDescription(req.description() == null || req.description().isBlank() ? null : req.description().trim());
        s.setAddress(req.address().trim());
        s.setCity(req.city().trim());
        s.setLatitude(req.latitude());
        s.setLongitude(req.longitude());
        s.getFacilities().clear();
        if (req.facilities() != null) {
            s.getFacilities().addAll(req.facilities());
        }
        applyPeak(s, req);

        boolean home = profile.getHostType() == HostType.HOME_OWNER;
        if (home && req.chargers().size() > MAX_HOME_CHARGERS) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "TOO_MANY_CHARGERS",
                    "A home listing can have at most " + MAX_HOME_CHARGERS + " chargers");
        }
        Set<String> labels = new HashSet<>();
        for (ChargerInput in : req.chargers()) {
            if (!labels.add(in.label().trim().toLowerCase())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "DUPLICATE_LABEL",
                        "Two chargers are called \"" + in.label().trim() + "\" — give each a different name");
            }
            if (home && (in.connectorType().isDc() || in.powerKw().compareTo(MAX_HOME_KW) > 0)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "HOME_CHARGER_LIMIT",
                        in.label().trim() + ": home chargers must be AC and at most 22 kW");
            }
            checkPrice(in);
            if (in.status() == ChargerStatus.OCCUPIED) {
                throw ApiException.badRequest(in.label().trim() + ": status can be Available or Out of service");
            }
        }

        Map<Long, Charger> existing = new HashMap<>();
        s.getChargers().forEach(c -> existing.put(c.getId(), c));
        Set<Long> kept = req.chargers().stream().map(ChargerInput::id).filter(java.util.Objects::nonNull)
                .collect(Collectors.toSet());
        for (Long id : kept) {
            if (!existing.containsKey(id)) {
                throw ApiException.notFound("Charger " + id + " is not part of this listing");
            }
        }
        for (Charger c : new ArrayList<>(s.getChargers())) {
            if (!kept.contains(c.getId())) {
                if (bookings.existsByChargerId(c.getId()) || queue.existsByOfferedChargerId(c.getId())) {
                    throw new ApiException(HttpStatus.CONFLICT, "CHARGER_HAS_BOOKINGS",
                            c.getLabel() + " has bookings — set it Out of service instead of removing it");
                }
                s.getChargers().remove(c);
            }
        }
        for (ChargerInput in : req.chargers()) {
            Charger c = in.id() != null ? existing.get(in.id())
                    : new Charger(in.label().trim(), in.connectorType(), in.powerKw(), BigDecimal.ZERO,
                            ChargerStatus.AVAILABLE);
            c.setLabel(in.label().trim());
            c.setConnectorType(in.connectorType());
            c.setPowerKw(in.powerKw());
            c.setPricingModel(in.pricingModel());
            c.setPricePerMinute(in.pricingModel() == PricingModel.PER_MINUTE ? in.price() : null);
            c.setSessionPrice(in.pricingModel() == PricingModel.FIXED ? in.price() : null);
            c.setPricePerKwh(perKwhEquivalent(in.pricingModel(), in.price(), in.powerKw()));
            if (in.status() != null && c.getStatus() != ChargerStatus.OCCUPIED) {
                c.setStatus(in.status());
            }
            if (in.id() == null) {
                s.addCharger(c);
            }
        }
    }

    private static void applyPeak(Station s, ListingRequest req) {
        int given = (req.peakStart() != null ? 1 : 0) + (req.peakEnd() != null ? 1 : 0)
                + (req.peakMultiplier() != null ? 1 : 0);
        boolean none = given == 0 || (req.peakMultiplier() != null && req.peakMultiplier().compareTo(BigDecimal.ONE) == 0);
        if (none) {
            s.setPeakStart(null);
            s.setPeakEnd(null);
            s.setPeakMultiplier(BigDecimal.ONE); // "no peak pricing" (keeps PricingDefaults from adding one)
            return;
        }
        if (given != 3) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PEAK_INCOMPLETE",
                    "Set the peak start, end and multiplier — or turn peak pricing off");
        }
        if (req.peakStart().equals(req.peakEnd())) {
            throw ApiException.badRequest("Peak start and end can't be the same");
        }
        s.setPeakStart(req.peakStart());
        s.setPeakEnd(req.peakEnd());
        s.setPeakMultiplier(req.peakMultiplier().setScale(2, RoundingMode.HALF_UP));
    }

    /** Pricing Set limits — keeps prices fair for drivers. */
    static void checkPrice(ChargerInput in) {
        BigDecimal min;
        BigDecimal max;
        String unit;
        switch (in.pricingModel()) {
            case PER_MINUTE -> { min = BigDecimal.ONE; max = new BigDecimal("50"); unit = "per minute"; }
            case FIXED -> { min = new BigDecimal("100"); max = new BigDecimal("5000"); unit = "per session"; }
            default -> { min = new BigDecimal("20"); max = new BigDecimal("200"); unit = "per kWh"; }
        }
        if (in.price().compareTo(min) < 0 || in.price().compareTo(max) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PRICE_OUT_OF_RANGE",
                    in.label().trim() + ": price " + unit + " must be Rs " + min.toPlainString() + "–" + max.toPlainString());
        }
    }

    /**
     * Per-kWh figure drivers compare stations by. Per minute: what one kWh costs at ~90 % of rated power.
     * Fixed: a typical 20 kWh session.
     */
    static BigDecimal perKwhEquivalent(PricingModel model, BigDecimal price, BigDecimal powerKw) {
        return switch (model) {
            case PER_MINUTE -> price.multiply(BigDecimal.valueOf(60))
                    .divide(powerKw.multiply(new BigDecimal("0.9")), 2, RoundingMode.HALF_UP);
            case FIXED -> price.divide(BigDecimal.valueOf(20), 2, RoundingMode.HALF_UP);
            default -> price.setScale(2, RoundingMode.HALF_UP);
        };
    }

    // ---------- availability calendar ----------

    @Transactional(readOnly = true)
    public CalendarResponse calendar(Long ownerId, Long id, String month) {
        Station s = own(ownerId, id);
        LocalDate today = LocalDate.now(clock);
        YearMonth ym;
        try {
            ym = month == null || month.isBlank() ? YearMonth.from(today) : YearMonth.parse(month);
        } catch (DateTimeParseException e) {
            throw ApiException.badRequest("Month must look like 2026-12");
        }
        LocalDate first = ym.atDay(1);
        LocalDate last = ym.atEndOfMonth();
        List<Booking> monthBookings = bookings.findByStationIdAndStartAtLessThanAndEndAtGreaterThanOrderByStartAtAsc(
                id, last.plusDays(1).atStartOfDay(), first.atStartOfDay());
        Map<LocalDate, BlockedDate> blocked = new HashMap<>();
        s.getBlockedDates().forEach(b -> blocked.put(b.getDate(), b));

        List<CalendarDay> days = new ArrayList<>();
        for (LocalDate d = first; !d.isAfter(last); d = d.plusDays(1)) {
            LocalDate day = d;
            List<CalendarBooking> dayBookings = monthBookings.stream()
                    .filter(b -> b.getStartAt().toLocalDate().equals(day))
                    .filter(b -> b.getStatus() != BookingStatus.CANCELLED)
                    .map(b -> new CalendarBooking(b.getId(), b.getReference(), b.getStartAt(), b.getEndAt(),
                            b.getCharger().getLabel(), firstName(b.getUser()), b.getStatus().name()))
                    .toList();
            String hours = s.hoursOn(day);
            BlockedDate bd = blocked.get(day);
            days.add(new CalendarDay(day, hours, !"Closed".equals(hours), bd != null,
                    bd == null ? null : bd.getReason(), day.isBefore(today), dayBookings));
        }
        return new CalendarResponse(ym.toString(), today, windows(s), days);
    }

    @Transactional
    public HoursResponse setHours(Long ownerId, Long id, List<HoursWindow> windows) {
        Station s = own(ownerId, id);
        Map<DayOfWeek, List<HoursWindow>> byDay = windows.stream()
                .collect(Collectors.groupingBy(HoursWindow::day));
        for (Map.Entry<DayOfWeek, List<HoursWindow>> e : byDay.entrySet()) {
            String day = pretty(e.getKey());
            if (e.getValue().size() > MAX_WINDOWS_PER_DAY) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "TOO_MANY_WINDOWS",
                        day + ": at most " + MAX_WINDOWS_PER_DAY + " opening windows");
            }
            List<HoursWindow> sorted = e.getValue().stream().sorted(Comparator.comparing(HoursWindow::opensAt)).toList();
            for (int i = 0; i < sorted.size(); i++) {
                HoursWindow w = sorted.get(i);
                if (!w.opensAt().isBefore(w.closesAt())) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_WINDOW",
                            day + ": closing time must be after opening time (use 23:59 for midnight)");
                }
                if (w.opensAt().getMinute() % 15 != 0 || (!w.closesAt().equals(END_OF_DAY) && w.closesAt().getMinute() % 15 != 0)) {
                    throw ApiException.badRequest(day + ": use times in 15-minute steps");
                }
                if (i > 0 && w.opensAt().isBefore(sorted.get(i - 1).closesAt())) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "OVERLAPPING_WINDOWS", day + ": opening windows overlap");
                }
            }
        }
        s.getWeeklyHours().clear();
        windows.forEach(w -> s.getWeeklyHours().add(new WeeklyHours(w.day(), w.opensAt(), w.closesAt())));
        boolean always = byDay.size() == 7 && windows.stream()
                .allMatch(w -> w.opensAt().equals(LocalTime.MIDNIGHT) && w.closesAt().equals(END_OF_DAY));
        s.setOpen24Hours(always);
        LocalDateTime now = LocalDateTime.now(clock);
        int outside = (int) bookings.findByStationIdAndStatusInAndEndAtGreaterThan(id, ACTIVE, now).stream()
                .filter(b -> !s.isOpenAt(b.getStartAt())).count();
        return new HoursResponse(windows(s), outside);
    }

    @Transactional
    public CalendarResponse block(Long ownerId, Long id, BlockDateRequest req) {
        Station s = own(ownerId, id);
        LocalDate today = LocalDate.now(clock);
        if (req.date().isBefore(today) || req.date().isAfter(today.plusDays(BLOCK_DAYS_AHEAD))) {
            throw ApiException.badRequest("Choose a date from today to " + BLOCK_DAYS_AHEAD + " days ahead");
        }
        long clashing = bookings.findByStationIdAndStatusInAndEndAtGreaterThan(id, ACTIVE, req.date().atStartOfDay())
                .stream().filter(b -> b.getStartAt().isBefore(req.date().plusDays(1).atStartOfDay())).count();
        if (clashing > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "BOOKINGS_ON_DATE",
                    clashing + " booking(s) on this day — drivers are counting on them, so the day can't be blocked");
        }
        s.getBlockedDates().removeIf(b -> b.getDate().equals(req.date()));
        s.getBlockedDates().add(new BlockedDate(req.date(),
                req.reason() == null || req.reason().isBlank() ? null : req.reason().trim()));
        return calendar(ownerId, id, YearMonth.from(req.date()).toString());
    }

    @Transactional
    public CalendarResponse unblock(Long ownerId, Long id, LocalDate date) {
        Station s = own(ownerId, id);
        s.getBlockedDates().removeIf(b -> b.getDate().equals(date));
        return calendar(ownerId, id, YearMonth.from(date).toString());
    }

    // ---------- helpers ----------

    private Station own(Long ownerId, Long id) {
        return stations.findWithDetailsById(id)
                .filter(s -> s.getOwner() != null && s.getOwner().getId().equals(ownerId))
                .orElseThrow(() -> ApiException.notFound("Listing not found"));
    }

    static List<HoursWindow> windows(Station s) {
        return s.getWeeklyHours().stream()
                .sorted(Comparator.comparing(WeeklyHours::getDay).thenComparing(WeeklyHours::getOpensAt))
                .map(w -> new HoursWindow(w.getDay(), w.getOpensAt(), w.getClosesAt())).toList();
    }

    private ListingResponse toResponse(Station s, List<Booking> stationBookings, LocalDateTime now) {
        int upcoming = (int) stationBookings.stream()
                .filter(b -> ACTIVE.contains(b.getStatus()) && b.getEndAt().isAfter(now)).count();
        List<Booking> done = stationBookings.stream().filter(b -> b.getStatus() == BookingStatus.COMPLETED).toList();
        BigDecimal earnings = done.stream().map(Booking::getEstimatedCost).reduce(BigDecimal.ZERO, BigDecimal::add);
        List<HostCharger> chargers = s.getChargers().stream().map(c -> new HostCharger(c.getId(), c.getLabel(),
                c.getConnectorType(), c.getPowerKw(), c.getPricingModel(),
                switch (c.getPricingModel()) {
                    case PER_MINUTE -> c.getPricePerMinute();
                    case FIXED -> c.getSessionPrice();
                    default -> c.getPricePerKwh();
                },
                c.getPricePerKwh(), CostCalculator.priceLabel(c), c.getStatus())).toList();
        Set<Facility> facilities = s.getFacilities().isEmpty() ? EnumSet.noneOf(Facility.class) : EnumSet.copyOf(s.getFacilities());
        boolean noPeak = !s.hasPeakPricing();
        return new ListingResponse(s.getId(), s.getName(), s.getDescription(), s.getCategory(), s.getAddress(),
                s.getCity(), s.getLatitude(), s.getLongitude(), facilities, chargers,
                noPeak ? null : s.getPeakStart(), noPeak ? null : s.getPeakEnd(), noPeak ? null : s.getPeakMultiplier(),
                s.isListed(), s.getVerificationStatus(), s.badge(), visibilityNote(s),
                s.getRating(), s.getReviewCount(), s.hoursOn(now.toLocalDate()), windows(s),
                upcoming, done.size(), earnings);
    }

    static String visibilityNote(Station s) {
        return switch (s.getVerificationStatus()) {
            case PENDING -> "Waiting for verification — drivers will see it once an admin verifies you";
            case REJECTED -> "Verification needs changes — update your host details";
            default -> s.isListed() ? null : "Paused — hidden from drivers";
        };
    }

    private static String firstName(User u) {
        String n = u.getFullName() == null ? "Driver" : u.getFullName().trim();
        int sp = n.indexOf(' ');
        return sp > 0 ? n.substring(0, sp) : n;
    }

    private static String pretty(DayOfWeek d) {
        return d.name().charAt(0) + d.name().substring(1).toLowerCase();
    }
}
