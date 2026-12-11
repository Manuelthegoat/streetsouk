import { C, CartBadge, F } from "@/components/street-souk-ui";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Image, ImageBackground } from "@/components/async-image";
import { useEffect, useState } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ActivityIndicator,
  Image as NativeImage,
} from "react-native";
import { useStreetSoukStore } from "@/context/street-souk-store";
import { useVendors } from "@/hooks/use-vendors";
import { vendorImage } from "@/lib/vendor-assets";
import { groupByDay, useSchedule } from "@/hooks/use-schedule";
import { useFaqs } from "@/hooks/use-faqs";
import { formatTimeRange } from "@/lib/format";
import { scheduleImage } from "@/lib/vendor-assets";
import { isPastEvent, isUpcomingEvent } from "@/lib/event-dates";
import {
  FaqSkeleton,
  ImageRowSkeleton,
  LineupSkeleton,
  ScheduleSkeleton,
  Bone,
  FeedSkeleton,
} from "@/components/skeleton";
import { useLineup } from "@/hooks/use-lineup";
import { useEvent } from "@/hooks/use-events";
import { useFeed } from "@/hooks/use-feed";
import { timeAgo } from "@/lib/format";
import { useEventVendors } from "@/hooks/use-event-vendors";
import { useEventGallery } from "@/hooks/use-event-gallery";
import { useAuth } from "@/context/auth-context";
import { useTicketOwnership } from "@/context/ticket-ownership-context";
import { lookupAttendeeTickets, type AttendeeTicket } from "@/lib/attendee-tickets";
import QRCode from "react-native-qrcode-svg";
import MapScreen from "@/app/map";

const tabs = [
  "Tickets",
  "Event Map",
  "Live",
  "Schedule",
  "Marketplace",
  "Lineup",
  "FAQ",
  "Gallery",
] as const;
type EventTab = (typeof tabs)[number];

export default function EventDetailScreen() {
  const router = useRouter();
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>();
  const { event, loading: eventLoading } = useEvent(id);
  const { user } = useAuth();
  const { hasTicketsForEvent } = useTicketOwnership();
  const eventId = event?.id ?? null;
  const pastEvent = !!event && isPastEvent(event);
  const mapLocked = !!event && isUpcomingEvent(event);
  const eventTicketOwnership = event?.slug ? hasTicketsForEvent(event.slug) : null;
  const visibleTabs = pastEvent
    ? tabs.filter((eventTab) => eventTab === "Gallery")
    : mapLocked
      ? tabs.filter((eventTab) => eventTab === "Tickets")
      : tabs.filter((eventTab) => eventTab !== "Gallery");
  const ticketsUnavailable = eventLoading || !event || pastEvent;
  const ticketUnavailableLabel = eventLoading
    ? "CHECKING EVENT"
    : event
      ? "SALES ENDED"
      : "TICKETS UNAVAILABLE";
  const ticketUnavailableMessage = eventLoading
    ? "Checking whether ticket sales are open."
    : event
      ? "Ticket sales are closed because this event has ended."
      : "Ticket sales are unavailable for this event.";
  const [activeTab, setActiveTab] = useState<EventTab>(
    tabs.find((t) => t === tab) ?? "Tickets",
  );

  useEffect(() => {
    if (pastEvent && activeTab !== "Gallery") setActiveTab("Gallery");
    else if (!pastEvent && activeTab === "Gallery") setActiveTab("Tickets");
    if (mapLocked && activeTab !== "Tickets") setActiveTab("Tickets");
  }, [activeTab, mapLocked, pastEvent]);

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to events"
          onPress={() => router.back()}
          style={s.headerAction}
        >
          <Ionicons name="arrow-back" size={23} color={C.paper} />
        </Pressable>
        <Image
          accessibilityLabel="Street Souk"
          source={require("@/assets/images/ss-logo.png")}
          contentFit="contain"
          style={s.logo}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open cart"
          onPress={() => router.push("/cart")}
          style={[s.headerAction, s.cart]}
        >
          <View>
            <Ionicons name="cart-outline" size={23} color={C.paper} />
            <CartBadge />
          </View>
        </Pressable>
      </View>
      {pastEvent && (
        <View style={s.pastEventBanner} accessibilityRole="text">
          <Ionicons name="time-outline" size={16} color={C.ink} />
          <Text style={s.pastEventBannerText}>PAST EVENT · SALES ENDED</Text>
        </View>
      )}
      {!mapLocked && <ScrollView
        horizontal
        style={s.tabs}
        contentContainerStyle={s.tabsContent}
        showsHorizontalScrollIndicator={false}
      >
        {visibleTabs.map((tab) => (
          <Pressable
            key={tab}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === tab }}
            onPress={() => setActiveTab(tab)}
            style={[s.tab, activeTab === tab && s.tabActive]}
          >
            <Text style={[s.tabText, activeTab === tab && s.tabTextActive]}>
              {tab.toUpperCase()}
            </Text>
          </Pressable>
        ))}
      </ScrollView>}
      {activeTab === "Event Map" && !mapLocked ? (
        <View style={s.mapTabContent}>
          <MapScreen embedded />
        </View>
      ) : <ScrollView
        contentContainerStyle={mapLocked ? s.upcomingContent : s.content}
        showsVerticalScrollIndicator={false}
      >
        {mapLocked ? (
          user && eventTicketOwnership === null ? (
            <View style={s.ownershipChecking}>
              <ActivityIndicator color={C.neon} />
              <Text style={s.upcomingFootnote}>CHECKING YOUR TICKETS</Text>
            </View>
          ) : eventTicketOwnership === true ? (
            <EventTicketContent
              eventName={event?.title ?? "STREET SOUK 2026"}
              eventDetail={[event?.date_label, event?.location].filter(Boolean).join("  ·  ")}
              eventSlug={event?.slug}
              hasTickets
              unavailable={ticketsUnavailable}
              unavailableLabel={ticketUnavailableLabel}
              unavailableMessage={ticketUnavailableMessage}
              onPress={() => router.push({ pathname: "/my-tickets", params: { eventSlug: event?.slug ?? "streetsouk-2026" } })}
            />
          ) : <UpcomingEventLanding
            event={event}
            loading={eventLoading}
            onGetTickets={() => {
              if (!user) {
                router.push("/sign-in");
                return;
              }
              router.push({
                pathname: "/tickets",
                params: { eventSlug: event?.slug ?? "streetsouk-2026" },
              });
            }}
          />
        ) : pastEvent ? (
          <GalleryContent eventId={eventId} />
        ) : <>
        {activeTab !== "Marketplace" && (
          <>
            {eventLoading ? (
              <>
                <Bone width="75%" height={30} />
                <Bone width="50%" height={12} style={{ marginTop: 10 }} />
              </>
            ) : (
              <>
                <Text style={s.eventName}>{event?.title ?? "EVENT"}</Text>
                <Text style={s.eventMeta}>
                  {[event?.location, event?.date_label]
                    .filter(Boolean)
                    .join(" / ")}
                </Text>
              </>
            )}
            <View style={s.rule} />
            {!eventLoading && !event && (
              <Text style={s.sectionEyebrow}>
                THIS EVENT IS NO LONGER AVAILABLE.
              </Text>
            )}
          </>
        )}
        {activeTab === "Schedule" && <ScheduleContent eventId={eventId} />}
        {activeTab === "Marketplace" && (
          <MarketplaceContent
            eventId={eventId}
            eventSlug={event?.slug ?? null}
          />
        )}
        {activeTab === "Lineup" && <LineupContent eventId={eventId} />}
        {activeTab === "FAQ" && <Faq eventId={eventId} />}
        {activeTab === "Live" && <LiveContent eventId={eventId} />}
        {activeTab === "Tickets" && (
          <EventTicketContent
            eventName={event?.title ?? "STREET SOUK 2026"}
            eventDetail={[event?.date_label, event?.location]
              .filter(Boolean)
              .join("  ·  ")}
            eventSlug={event?.slug}
            hasTickets={eventTicketOwnership === true}
            ownershipLoading={!!user && eventTicketOwnership === null}
            unavailable={ticketsUnavailable}
            unavailableLabel={ticketUnavailableLabel}
            unavailableMessage={ticketUnavailableMessage}
            onPress={() => {
              if (eventTicketOwnership === true) {
                router.push({ pathname: "/my-tickets", params: { eventSlug: event?.slug ?? "streetsouk-2026" } });
                return;
              }
              if (!user) {
                router.push("/sign-in");
                return;
              }
              router.push({
                pathname: "/tickets",
                params: {
                  eventSlug: event?.slug ?? "streetsouk-2026",
                  pastEvent: event && isPastEvent(event) ? "true" : "false",
                },
              });
            }}
          />
        )}
        </>}
      </ScrollView>}
    </SafeAreaView>
  );
}

function UpcomingEventLanding({
  event,
  loading,
  onGetTickets,
}: {
  event: ReturnType<typeof useEvent>["event"];
  loading: boolean;
  onGetTickets: () => void;
}) {
  const [coverFailed, setCoverFailed] = useState(false);

  useEffect(() => {
    setCoverFailed(false);
  }, [event?.cover_url]);

  return (
    <View>
      <View style={s.upcomingHero}>
        <ImageBackground
          source={
            event?.cover_url && !coverFailed
              ? { uri: event.cover_url }
              : require("@/assets/brands/bolacampaign.jpg")
          }
          imageStyle={s.upcomingHeroImage}
          blurRadius={2}
          onError={() => setCoverFailed(true)}
          style={[StyleSheet.absoluteFill, s.upcomingHeroBackground]}
        />
        <View style={s.upcomingHeroShade} />
        <View style={s.upcomingHeroCopy}>
          <Text style={s.upcomingEyebrow}>{event?.badge ?? "UPCOMING EVENT"}</Text>
          <Text style={s.upcomingTitle}>{loading ? "LOADING EVENT" : event?.title ?? "EVENT"}</Text>
        </View>
      </View>

      <View style={s.upcomingInfo}>
        <Text style={s.upcomingSectionLabel}>THE NEXT STREET SOUK</Text>
        <Text style={s.upcomingDescription}>
          {event?.description || "Get ready for a day of fashion, culture, music and community. Join us at Street Souk."}
        </Text>
        <View style={s.upcomingMetaRow}>
          <View style={s.upcomingMetaIcon}><Ionicons name="calendar-outline" size={19} color={C.neon} /></View>
          <View style={s.upcomingMetaCopy}>
            <Text style={s.upcomingMetaLabel}>DATE</Text>
            <Text style={s.upcomingMetaValue}>{event?.date_label || "DATE TO BE ANNOUNCED"}</Text>
          </View>
        </View>
        <View style={s.upcomingMetaRow}>
          <View style={s.upcomingMetaIcon}><Ionicons name="location-outline" size={19} color={C.neon} /></View>
          <View style={s.upcomingMetaCopy}>
            <Text style={s.upcomingMetaLabel}>LOCATION</Text>
            <Text style={s.upcomingMetaValue}>{event?.location || "LOCATION TO BE ANNOUNCED"}</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Get tickets for ${event?.title ?? "this event"}`}
          disabled={loading || !event}
          style={[s.upcomingTicketButton, (loading || !event) && s.upcomingTicketButtonDisabled]}
          onPress={onGetTickets}
        >
          <Text style={s.upcomingTicketButtonText}>GET TICKETS</Text>
          <Ionicons name="arrow-forward" size={20} color={C.ink} />
        </Pressable>
        <Text style={s.upcomingFootnote}>BE THERE WHEN IT HAPPENS.</Text>
      </View>
    </View>
  );
}

function GalleryContent({ eventId }: { eventId: string | null }) {
  const { images, loading, error, reload } = useEventGallery(eventId);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  if (loading) {
    return <View style={s.galleryGrid}>{[0, 1, 2, 3].map((key) => <Bone key={key} width="48%" height={170} />)}</View>;
  }
  if (error) {
    return (
      <Pressable onPress={reload} accessibilityRole="button">
        <Text style={s.galleryEmpty}>COULD NOT LOAD THE GALLERY. TAP TO RETRY.</Text>
      </Pressable>
    );
  }
  if (!images.length) {
    return <Text style={s.galleryEmpty}>EVENT PHOTOS WILL BE ADDED HERE.</Text>;
  }
  return (
    <View style={s.galleryGrid}>
      {images.map((image, index) => (
        failedImages.includes(image.id) ? (
          <View key={image.id} style={[s.galleryImage, s.galleryImageFailed]}>
            <Ionicons name="image-outline" size={25} color={C.muted} />
            <Text style={s.galleryImageFailedText}>PHOTO UNAVAILABLE</Text>
          </View>
        ) : (
          <NativeImage
            key={image.id}
            source={{ uri: image.image_url }}
            resizeMode="cover"
            accessibilityLabel={`Event gallery photo ${index + 1}`}
            style={s.galleryImage}
            onError={() => setFailedImages((current) => current.includes(image.id) ? current : [...current, image.id])}
          />
        )
      ))}
    </View>
  );
}

function EventTicketContent({
  eventName,
  eventDetail,
  eventSlug,
  hasTickets,
  ownershipLoading = false,
  unavailable,
  unavailableLabel,
  unavailableMessage,
  onPress,
}: {
  eventName: string;
  eventDetail: string;
  eventSlug?: string;
  hasTickets: boolean;
  ownershipLoading?: boolean;
  unavailable: boolean;
  unavailableLabel: string;
  unavailableMessage: string;
  onPress: () => void;
}) {
  const [ownedTickets, setOwnedTickets] = useState<AttendeeTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (!hasTickets || !eventSlug) {
      setOwnedTickets([]);
      setLoadingTickets(false);
      setLoadFailed(false);
      return;
    }
    let active = true;
    setLoadingTickets(true);
    setLoadFailed(false);
    lookupAttendeeTickets({ used: false, eventSlug, limit: 100 })
      .then((page) => {
        if (!active) return;
        setOwnedTickets(page.items.flatMap((order) => order.tickets ?? []));
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      })
      .finally(() => {
        if (active) setLoadingTickets(false);
      });
    return () => {
      active = false;
    };
  }, [eventSlug, hasTickets]);

  if (ownershipLoading || (hasTickets && loadingTickets)) {
    return (
      <View style={[s.ticketFeature, s.ticketStatusCard]}>
        <ActivityIndicator color={C.neon} />
        <Text style={s.ticketFeatureBody}>Checking your event pass...</Text>
      </View>
    );
  }

  if (hasTickets) {
    const ticketsWithQr = ownedTickets.filter(
      (ticket) => ticket.status === "VALID" && !!ticket.qrCode,
    );
    return (
      <View style={[s.ticketFeature, s.ownedTicketFeature]}>
        <Text style={s.ticketFeatureEyebrow}>YOUR STREET SOUK PASS</Text>
        <Text style={s.ticketFeatureTitle}>YOU’RE ON THE LIST.</Text>
        <Text style={s.ticketFeatureBody}>
          {loadFailed
            ? "We couldn’t load your entry code right now. Try refreshing your tickets."
            : ticketsWithQr.length
              ? "Show your valid pass at the venue entrance."
              : "Your pass is confirmed. Your entry code is not available yet."}
        </Text>
        {ticketsWithQr.map((ticket) => (
          <View key={ticket.id} style={s.eventQrTicket}>
            <Text style={s.eventQrTicketName}>{ticket.name || "STREET SOUK PASS"}</Text>
            <View style={s.eventQrFrame}>
              <QRCode value={ticket.qrCode!} size={196} backgroundColor="#FFFFFF" color="#050505" />
            </View>
            <Text style={s.qrCaption}>Show this code at the venue entrance</Text>
          </View>
        ))}
        {!ticketsWithQr.length && (
          <Pressable accessibilityRole="button" onPress={onPress} style={s.ticketFeatureButton}>
            <Text style={s.ticketFeatureButtonText}>VIEW MY TICKETS</Text>
            <Ionicons name="arrow-forward" size={20} color={C.ink} />
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <TicketFeature
      eventName={eventName}
      eventDetail={eventDetail}
      unavailable={unavailable}
      unavailableLabel={unavailableLabel}
      unavailableMessage={unavailableMessage}
      onPress={onPress}
    />
  );
}

function TicketFeature({
  eventName,
  eventDetail,
  unavailable,
  unavailableLabel,
  unavailableMessage,
  onPress,
}: {
  eventName: string;
  eventDetail: string;
  unavailable: boolean;
  unavailableLabel: string;
  unavailableMessage: string;
  onPress: () => void;
}) {
  return (
    <View style={s.ticketFeature}>
      <View style={s.ticketFeatureTop}>
        <View style={s.ticketFeatureIcon}>
          <Ionicons name="ticket" size={25} color={C.ink} />
        </View>
        <View style={s.ticketSecureBadge}>
          <View style={s.ticketSecureDot} />
          <Text style={s.ticketSecureText}>OFFICIAL TICKETS</Text>
        </View>
      </View>
      <Text style={s.ticketFeatureEyebrow}>YOUR WAY IN STARTS HERE</Text>
      <Text style={s.ticketFeatureTitle}>
        {unavailable ? "TICKETS\nUNAVAILABLE." : "GET YOUR\nSTREET SOUK PASS."}
      </Text>
      <Text style={s.ticketFeatureBody}>
        {unavailable
          ? unavailableMessage
          : "Pick your pass, add your details, and check out securely with Jetron."}
      </Text>
      <View style={s.ticketEventStrip}>
        <View style={s.ticketEventMark}>
          <Ionicons name="sparkles-outline" size={18} color={C.neon} />
        </View>
        <View style={s.ticketEventCopy}>
          <Text style={s.ticketEventLabel}>YOU’RE BOOKING FOR</Text>
          <Text numberOfLines={1} style={s.ticketEventName}>
            {eventName}
          </Text>
          {!!eventDetail && (
            <Text numberOfLines={1} style={s.ticketEventDetail}>
              {eventDetail}
            </Text>
          )}
        </View>
        <Ionicons name="arrow-forward" size={17} color={C.neon} />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: unavailable }}
        disabled={unavailable}
        style={[s.ticketFeatureButton, unavailable && s.ticketFeatureButtonDisabled]}
        onPress={onPress}
      >
        <Text
          style={[
            s.ticketFeatureButtonText,
            unavailable && s.ticketFeatureButtonTextDisabled,
          ]}
        >
          {unavailable ? unavailableLabel : "BUY TICKETS"}
        </Text>
        {!unavailable && <Ionicons name="arrow-forward" size={20} color={C.ink} />}
      </Pressable>
      <View style={s.ticketFeatureFoot}>
        <Ionicons name="shield-checkmark-outline" size={15} color={C.muted} />
        <Text style={s.ticketFeatureFootText}>
          Secure payment · Tickets delivered by email
        </Text>
      </View>
    </View>
  );
}

function ScheduleContent({ eventId }: { eventId: string | null }) {
  const [filter, setFilter] = useState("ALL");
  const { toggleSavedEvent, isEventSaved } = useStreetSoukStore();
  const { items, loading, error, reload } = useSchedule(eventId);
  const days = groupByDay(
    filter === "ALL" ? items : items.filter((i) => i.category === filter),
  );
  return (
    <View>
      <Text style={s.sectionEyebrow}>TIMES SHOWN IN LOCAL TIME</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.scheduleFilters}
      >
        {["ALL", "DROP", "STAGE", "DJ"].map((item) => (
          <Pressable
            key={item}
            onPress={() => setFilter(item)}
            style={[
              s.scheduleFilter,
              filter === item && s.scheduleFilterActive,
            ]}
          >
            <Text
              style={[
                s.scheduleFilterText,
                filter === item && s.scheduleFilterTextActive,
              ]}
            >
              {item}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      {loading && <ScheduleSkeleton />}
      {error && (
        <Pressable onPress={reload}>
          <Text style={s.sectionEyebrow}>
            COULD NOT LOAD SCHEDULE. TAP TO RETRY.
          </Text>
        </Pressable>
      )}
      {days.map((day) => (
        <View key={day.day}>
          <View style={s.scheduleDay}>
            <Text style={s.scheduleDayTitle}>DAY {day.day}</Text>
            {day.label && <Text style={s.scheduleDayDate}>{day.label}</Text>}
          </View>
          {day.items.map((item) => (
            <View key={item.id} style={s.scheduleItem}>
              <Text style={s.scheduleTime}>
                {formatTimeRange(item.start_time, item.end_time)}
              </Text>
              <View style={s.scheduleCard}>
                <Image
                  source={scheduleImage(item.category, item.image_url)}
                  style={s.scheduleImage}
                  contentFit="cover"
                />
                <View style={s.scheduleCopy}>
                  <Text style={s.scheduleTitle}>{item.title}</Text>
                  <View style={s.scheduleLocation}>
                    <Ionicons
                      name="location-outline"
                      size={13}
                      color={C.neon}
                    />
                    <Text numberOfLines={1} style={s.schedulePlace}>
                      {item.place}
                    </Text>
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${isEventSaved(item.id) ? "Unsave" : "Save"} ${item.title}`}
                  accessibilityState={{ selected: isEventSaved(item.id) }}
                  onPress={() => toggleSavedEvent(item.id)}
                  style={s.scheduleStar}
                >
                  <Ionicons
                    name={isEventSaved(item.id) ? "star" : "star-outline"}
                    size={21}
                    color={isEventSaved(item.id) ? C.neon : C.paper}
                  />
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function MarketplaceContent({
  eventId,
  eventSlug,
}: {
  eventId: string | null;
  eventSlug: string | null;
}) {
  const router = useRouter();
  const { toggleFavorite, isFavorite } = useStreetSoukStore();
  const { vendors, loading, error, reload } = useEventVendors(eventId);
  const [filter, setFilter] = useState<"ALL" | "FAVORITES" | "SPONSORS">("ALL");
  const [query, setQuery] = useState("");
  const filtered = vendors.filter((vendor) => {
    const matchesFilter =
      filter === "ALL" ||
      (filter === "FAVORITES" ? isFavorite(vendor.slug) : vendor.is_sponsor);
    const matchesSearch =
      `${vendor.name} ${vendor.category} ${vendor.booth ?? ""} ${vendor.detail ?? ""}`
        .toLowerCase()
        .includes(query.trim().toLowerCase());
    return matchesFilter && matchesSearch;
  });
  return (
    <View style={s.marketplace}>
      <View style={s.filterRow}>
        <View style={s.filterSpacer} />
        {(["ALL", "FAVORITES", "SPONSORS"] as const).map((item) => (
          <Pressable
            key={item}
            accessibilityRole="tab"
            accessibilityState={{ selected: filter === item }}
            onPress={() => setFilter(item)}
            style={[s.marketFilter, filter === item && s.marketFilterActive]}
          >
            <Text
              style={[
                s.marketFilterText,
                filter === item && s.marketFilterTextActive,
              ]}
            >
              {item}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={s.marketSearch}>
        <Ionicons name="search" size={19} color={C.muted} />
        <TextInput
          accessibilityLabel="Search for vendors and brands"
          value={query}
          onChangeText={setQuery}
          placeholder="Search for vendors & brands"
          placeholderTextColor={C.muted}
          style={s.marketSearchInput}
        />
        {query.length > 0 && (
          <Pressable
            accessibilityLabel="Clear search"
            onPress={() => setQuery("")}
          >
            <Ionicons name="close-circle" size={18} color={C.muted} />
          </Pressable>
        )}
      </View>
      {loading && <ImageRowSkeleton count={4} />}
      <View style={s.marketList}>
        {filtered.map((vendor) => (
          <View key={vendor.id} style={s.brandCard}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open ${vendor.name}`}
              onPress={() =>
                router.push({
                  pathname: "/event-vendor/[slug]",
                  params: { slug: vendor.slug, event: eventSlug ?? "" },
                })
              }
              style={s.brandCardMain}
            >
              <Image
                source={vendorImage(
                  vendor.slug,
                  "campaign",
                  vendor.campaign_url,
                )}
                contentFit="cover"
                style={s.brandCardImage}
              />
              <View style={s.brandCardCopy}>
                <Text numberOfLines={1} style={s.brandCardName}>
                  {vendor.name}
                </Text>
                {vendor.booth && (
                  <View style={s.brandLocation}>
                    <Ionicons
                      name="location-outline"
                      size={12}
                      color={C.neon}
                    />
                    <Text style={s.brandLocationText}>
                      BOOTH {vendor.booth}
                    </Text>
                  </View>
                )}
                <Text numberOfLines={2} style={s.brandDescription}>
                  {vendor.detail}
                </Text>
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${isFavorite(vendor.slug) ? "Remove" : "Add"} ${vendor.name} ${isFavorite(vendor.slug) ? "from" : "to"} favorites`}
              accessibilityState={{ selected: isFavorite(vendor.slug) }}
              onPress={() => toggleFavorite(vendor.slug)}
              style={s.brandStar}
            >
              <Ionicons
                name={isFavorite(vendor.slug) ? "star" : "star-outline"}
                size={21}
                color={isFavorite(vendor.slug) ? C.neon : C.paper}
              />
            </Pressable>
          </View>
        ))}
        {error && (
          <Pressable style={s.empty} onPress={reload}>
            <Text style={s.emptyText}>
              COULD NOT LOAD BRANDS. TAP TO RETRY.
            </Text>
          </Pressable>
        )}
        {!loading && !error && filtered.length === 0 && (
          <View style={s.empty}>
            <Ionicons
              name={filter === "SPONSORS" ? "ribbon-outline" : "search-outline"}
              size={23}
              color={C.muted}
            />
            <Text style={s.emptyText}>
              {filter === "SPONSORS"
                ? "SPONSOR BRANDS WILL BE LISTED HERE."
                : "NO BRANDS MATCH YOUR SEARCH."}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
function LineupContent({ eventId }: { eventId: string | null }) {
const { artists, loading, error, reload } = useLineup(eventId);
  if (loading) return <LineupSkeleton />;

  if (error) {
    return (
      <Pressable onPress={reload}>
        <Text style={s.sectionEyebrow}>
          COULD NOT LOAD THE LINEUP. TAP TO RETRY.
        </Text>
      </Pressable>
    );
  }

  if (artists.length === 0) {
    return (
      <View style={s.coming}>
        <Ionicons name="musical-notes-outline" size={27} color={C.neon} />
        <Text style={s.comingTitle}>LINEUP COMING SOON</Text>
        <Text style={s.body}>
          We’ll share performers, sets and appearances here as they’re
          announced.
        </Text>
      </View>
    );
  }

  return (
    <View style={s.lineupList}>
      <Text style={s.sectionEyebrow}>{artists.length} ON THE LINEUP</Text>
      {artists.map((artist, index) => (
        <View key={artist.id} style={s.lineupCard}>
          {artist.image_url ? (
            <Image
              source={{ uri: artist.image_url }}
              contentFit="cover"
              style={s.lineupImage}
            />
          ) : (
            <View style={[s.lineupImage, s.lineupPlaceholder]}>
              <Ionicons name="person-outline" size={46} color={C.muted} />
            </View>
          )}
          <View style={s.lineupBody}>
            <Text style={s.lineupIndex}>
              {String(index + 1).padStart(2, "0")}
            </Text>
            <Text style={s.lineupName}>{artist.name}</Text>
            {artist.description && (
              <Text style={s.lineupDescription}>{artist.description}</Text>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}
function LiveContent({ eventId }: { eventId: string | null }) {
  const router = useRouter();
  const { posts, loading, error, reload } = useFeed(eventId);

  if (loading) return <FeedSkeleton count={3} />;
  if (error) {
    return (
      <Pressable onPress={reload}>
        <Text style={s.sectionEyebrow}>
          COULD NOT LOAD UPDATES. TAP TO RETRY.
        </Text>
      </Pressable>
    );
  }

  return (
    <View>
      <Text style={s.sectionEyebrow}>HAPPENING NOW</Text>
      {posts.length === 0 && (
        <Text style={s.sectionEyebrow}>NOTHING POSTED YET.</Text>
      )}
      {posts.slice(0, 5).map((post) => (
        <Pressable
          key={post.id}
          style={s.liveRow}
          onPress={() =>
            router.push({
              pathname: "/feed/[id]",
              params: { id: post.id, event: post.event_id },
            })
          }
        >
          <View style={s.liveRowTop}>
            <Text style={s.liveMeta}>
              {post.is_urgent ? "URGENT · " : ""}
              {post.category}
            </Text>
            <Text style={s.liveMeta}>{timeAgo(post.published_at)}</Text>
          </View>
          <Text style={s.liveTitle}>{post.title}</Text>
        </Pressable>
      ))}
      <Pressable
        style={s.liveOpen}
        onPress={() =>
          router.push({ pathname: "/feed", params: { event: eventId ?? "" } })
        }
      >
        <Text style={s.liveOpenText}>OPEN THE FULL LIVE FEED</Text>
        <Ionicons name="arrow-forward" size={20} color={C.ink} />
      </Pressable>
    </View>
  );
}
function Faq({ eventId }: { eventId: string | null }) {
  const { faqs, loading } = useFaqs(eventId);
  const [open, setOpen] = useState<string | null | undefined>(undefined);
  const current = open === undefined ? faqs[0]?.id : open;
  return (
    <View>
      <Text style={s.faqTitle}>FREQUENTLY ASKED QUESTIONS</Text>
      {loading && <FaqSkeleton />}
      {faqs.map((faq) => (
        <Pressable
          key={faq.id}
          onPress={() => setOpen(current === faq.id ? null : faq.id)}
          style={s.faqRow}
        >
          <View style={s.faqQuestion}>
            <Text style={s.question}>{faq.question}</Text>
            <Ionicons
              name={current === faq.id ? "remove" : "add"}
              size={20}
              color={C.neon}
            />
          </View>
          {current === faq.id && <Text style={s.answer}>{faq.answer}</Text>}
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: {
    height: 58,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerAction: { width: 45, height: 42, justifyContent: "center" },
  cart: { alignItems: "flex-end" },
  logo: { width: 92, height: 38 },
  pastEventBanner: {
    minHeight: 38,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: C.muted,
  },
  pastEventBannerText: {
    color: C.ink,
    fontFamily: F.mono,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  tabs: {
    height: 49,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    flexGrow: 0,
  },
  tabsContent: { paddingHorizontal: 14, gap: 23, alignItems: "stretch" },
  tab: {
    justifyContent: "center",
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
    paddingHorizontal: 2,
  },
  tabActive: { borderBottomColor: C.neon },
  tabText: { color: C.muted, fontFamily: F.display, fontSize: 13 },
  tabTextActive: { color: C.neon },
  content: { padding: 18, paddingBottom: 40 },
  mapTabContent: { flex: 1, minHeight: 0 },
  upcomingContent: { padding: 16, paddingBottom: 38 },
  ownershipChecking: { minHeight: 310, alignItems: "center", justifyContent: "center", gap: 14 },
  upcomingHero: {
    height: 330,
    overflow: "hidden",
    justifyContent: "flex-end",
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: C.line,
  },
  upcomingHeroBackground: { zIndex: 0 },
  upcomingHeroImage: { ...StyleSheet.absoluteFillObject },
  upcomingHeroFallback: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 13,
    backgroundColor: C.panel,
  },
  upcomingHeroBrand: { color: C.neon, fontFamily: F.display, fontSize: 18, letterSpacing: 2 },
  upcomingHeroShade: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.58)",
  },
  upcomingHeroCopy: { zIndex: 2, padding: 20 },
  upcomingEyebrow: {
    color: C.neon,
    fontFamily: F.mono,
    fontSize: 9,
    letterSpacing: 1.1,
    marginBottom: 7,
  },
  upcomingTitle: {
    color: C.paper,
    fontFamily: F.display,
    fontSize: 39,
    lineHeight: 50,
    textShadowColor: "rgba(0,0,0,0.7)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  upcomingInfo: {
    padding: 18,
    marginTop: 14,
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: C.line,
  },
  upcomingSectionLabel: { color: C.neon, fontFamily: F.mono, fontSize: 9, letterSpacing: 1 },
  upcomingDescription: {
    color: C.paper,
    fontFamily: F.body,
    fontSize: 16,
    lineHeight: 23,
    marginTop: 10,
    marginBottom: 15,
  },
  upcomingMetaRow: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  upcomingMetaIcon: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.line,
  },
  upcomingMetaCopy: { flex: 1, gap: 4 },
  upcomingMetaLabel: { color: C.muted, fontFamily: F.mono, fontSize: 8, letterSpacing: 0.8 },
  upcomingMetaValue: { color: C.paper, fontFamily: F.bodyBold, fontSize: 14 },
  upcomingTicketButton: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 17,
    marginTop: 15,
    backgroundColor: C.neon,
  },
  upcomingTicketButtonDisabled: { opacity: 0.5 },
  upcomingTicketButtonText: { color: C.ink, fontFamily: F.mono, fontSize: 12, letterSpacing: 0.5 },
  upcomingFootnote: {
    color: C.muted,
    fontFamily: F.mono,
    fontSize: 8,
    textAlign: "center",
    letterSpacing: 1,
    marginTop: 14,
  },
  galleryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 4,
  },
  galleryImage: {
    width: "48%",
    aspectRatio: 1,
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: C.line,
  },
  galleryImageFailed: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  galleryImageFailedText: { color: C.muted, fontFamily: F.mono, fontSize: 8 },
  galleryEmpty: {
    color: C.muted,
    fontFamily: F.mono,
    fontSize: 10,
    lineHeight: 18,
    textAlign: "center",
    marginTop: 35,
    padding: 20,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.panel,
  },
  eventName: {
    color: C.neon,
    fontFamily: F.display,
    fontSize: 26,
    marginTop: 9,
  },
  eventMeta: { color: C.neon, fontFamily: F.mono, fontSize: 9, marginTop: 5 },
  rule: { height: 1, backgroundColor: C.line, marginTop: 17, marginBottom: 21 },
  feature: {
    minHeight: 280,
    justifyContent: "center",
    padding: 19,
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: C.line,
  },
  featureIcon: {
    width: 49,
    height: 49,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  eyebrow: { color: C.neon, fontFamily: F.mono, fontSize: 9 },
  featureTitle: {
    color: C.neon,
    fontFamily: F.display,
    fontSize: 29,
    marginTop: 6,
  },
  body: {
    color: C.muted,
    fontFamily: F.body,
    fontSize: 16,
    lineHeight: 22,
    marginTop: 6,
  },
  button: {
    marginTop: 22,
    backgroundColor: C.green,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  buttonText: { color: C.ink, fontFamily: F.mono, fontSize: 10 },
  ticketFeature: {
    padding: 17,
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: C.line,
    overflow: "hidden",
  },
  ticketStatusCard: { minHeight: 220, alignItems: "center", justifyContent: "center", gap: 12 },
  ownedTicketFeature: { alignItems: "flex-start" },
  eventQrTicket: { alignSelf: "stretch", alignItems: "center", marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: C.line },
  eventQrTicketName: { color: C.paper, fontFamily: F.display, fontSize: 18, marginBottom: 14 },
  eventQrFrame: { padding: 9, borderRadius: 16, backgroundColor: "#FFFFFF" },
  qrCaption: { color: C.muted, fontFamily: F.body, fontSize: 12, textAlign: "center", marginTop: 12 },
  ticketFeatureTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  ticketFeatureIcon: {
    width: 53,
    height: 53,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.neon,
    transform: [{ rotate: "-5deg" }],
  },
  ticketSecureBadge: {
    minHeight: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: C.line,
  },
  ticketSecureDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.neon,
  },
  ticketSecureText: { color: C.neon, fontFamily: F.mono, fontSize: 7 },
  ticketFeatureEyebrow: {
    color: C.neon,
    fontFamily: F.mono,
    fontSize: 8,
    letterSpacing: 0.8,
  },
  ticketFeatureTitle: {
    color: C.paper,
    fontFamily: F.display,
    fontSize: 31,
    lineHeight: 41,
    marginTop: 7,
  },
  ticketFeatureBody: {
    color: C.muted,
    fontFamily: F.body,
    fontSize: 15,
    lineHeight: 21,
    marginTop: 8,
  },
  ticketEventStrip: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    marginTop: 21,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.line,
  },
  ticketEventMark: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.line,
  },
  ticketEventCopy: { flex: 1 },
  ticketEventLabel: {
    color: C.muted,
    fontFamily: F.mono,
    fontSize: 7,
    letterSpacing: 0.4,
  },
  ticketEventName: {
    color: C.paper,
    fontFamily: F.bodyBold,
    fontSize: 15,
    marginTop: 2,
  },
  ticketEventDetail: {
    color: C.muted,
    fontFamily: F.body,
    fontSize: 11,
    marginTop: 1,
  },
  ticketFeatureButton: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    marginTop: 12,
    backgroundColor: C.neon,
  },
  ticketFeatureButtonDisabled: { backgroundColor: "#27332A" },
  ticketFeatureButtonText: {
    color: C.ink,
    fontFamily: F.mono,
    fontSize: 11,
    letterSpacing: 0.3,
  },
  ticketFeatureButtonTextDisabled: { color: C.muted },
  ticketFeatureFoot: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 13,
  },
  ticketFeatureFootText: { color: C.muted, fontFamily: F.body, fontSize: 12 },
  sectionEyebrow: { color: C.muted, fontFamily: F.mono, fontSize: 9 },
  scheduleFilters: { gap: 8, paddingVertical: 15 },
  scheduleFilter: {
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  scheduleFilterActive: { backgroundColor: C.neon, borderColor: C.neon },
  scheduleFilterText: { color: C.paper, fontFamily: F.mono, fontSize: 9 },
  scheduleFilterTextActive: { color: C.ink },
  scheduleDay: {
    minHeight: 43,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    marginBottom: 15,
  },
  scheduleDayTitle: { color: C.neon, fontFamily: F.display, fontSize: 21 },
  liveRow: {
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: C.line,
    padding: 16,
    gap: 8,
    marginTop: 12,
  },
  liveRowTop: { flexDirection: "row", justifyContent: "space-between" },
  liveMeta: { color: C.muted, fontFamily: F.mono, fontSize: 10 },
  liveTitle: {
    color: C.neon,
    fontFamily: F.display,
    fontSize: 22,
    lineHeight: 32,
  },
  liveOpen: {
    marginTop: 16,
    backgroundColor: C.neon,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  liveOpenText: { color: C.ink, fontFamily: F.display, fontSize: 16 },
  scheduleDayDate: { color: C.muted, fontFamily: F.mono, fontSize: 8 },
  scheduleItem: { marginBottom: 16 },
  scheduleTime: {
    color: C.neon,
    fontFamily: F.mono,
    fontSize: 11,
    marginBottom: 7,
    marginLeft: 2,
  },
  scheduleCard: {
    minHeight: 88,
    padding: 8,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.panel,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  scheduleImage: { width: 68, height: 68, backgroundColor: C.bg },
  scheduleCopy: { flex: 1, justifyContent: "center" },
  scheduleTitle: {
    color: C.neon,
    fontFamily: F.display,
    fontSize: 14,
    lineHeight: 23,
  },
  scheduleLocation: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 7,
  },
  schedulePlace: {
    color: C.muted,
    fontFamily: F.mono,
    fontSize: 8,
    flexShrink: 1,
  },
  scheduleStar: {
    width: 32,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  marketplace: { gap: 13 },
  filterRow: { flexDirection: "row", justifyContent: "flex-end", gap: 6 },
  filterSpacer: { flex: 1 },
  marketFilter: {
    borderWidth: 1,
    borderColor: C.line,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  marketFilterActive: { backgroundColor: C.neon, borderColor: C.neon },
  marketFilterText: { color: C.paper, fontFamily: F.mono, fontSize: 8 },
  marketFilterTextActive: { color: C.ink },
  marketSearch: {
    height: 46,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.panel,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  marketSearchInput: {
    flex: 1,
    color: C.paper,
    fontFamily: F.body,
    fontSize: 15,
    paddingVertical: 0,
  },
  marketList: { gap: 10 },
  brandCard: {
    minHeight: 105,
    padding: 9,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.panel,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandCardMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  brandCardImage: { width: 78, height: 84, backgroundColor: C.bg },
  brandCardCopy: { flex: 1, justifyContent: "center" },
  brandCardName: { color: C.neon, fontFamily: F.display, fontSize: 15 },
  brandLocation: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  brandLocationText: { color: C.neon, fontFamily: F.mono, fontSize: 8 },
  brandDescription: {
    color: C.muted,
    fontFamily: F.body,
    fontSize: 13,
    lineHeight: 16,
    marginTop: 4,
  },
  brandStar: {
    width: 34,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    minHeight: 150,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.panel,
  },
  emptyText: {
    color: C.muted,
    fontFamily: F.mono,
    fontSize: 9,
    textAlign: "center",
  },
  coming: {
    minHeight: 245,
    justifyContent: "center",
    alignItems: "flex-start",
    padding: 20,
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: C.line,
  },
  comingTitle: {
    color: C.neon,
    fontFamily: F.display,
    fontSize: 24,
    marginTop: 14,
  },
  lineupList: { gap: 18 },
  lineupCard: {
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: C.line,
  },
  lineupImage: { width: "100%", height: 340, backgroundColor: C.bg },
  lineupPlaceholder: { alignItems: "center", justifyContent: "center" },
  lineupBody: { padding: 18, gap: 8 },
  lineupIndex: { color: C.muted, fontFamily: F.mono, fontSize: 10 },
  lineupName: {
    color: C.neon,
    fontFamily: F.display,
    fontSize: 30,
    lineHeight: 40,
  },
  lineupDescription: {
    color: C.paper,
    fontFamily: F.body,
    fontSize: 16,
    lineHeight: 23,
  },
  faqTitle: {
    color: C.neon,
    fontFamily: F.display,
    fontSize: 20,
    marginBottom: 10,
  },
  faqRow: { borderTopWidth: 1, borderTopColor: C.line, paddingVertical: 16 },
  faqQuestion: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 15,
  },
  question: { color: C.neon, fontFamily: F.display, fontSize: 17, flex: 1 },
  answer: {
    color: C.muted,
    fontFamily: F.body,
    fontSize: 15,
    lineHeight: 21,
    marginTop: 11,
  },
});
