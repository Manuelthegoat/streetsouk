import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Linking, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { C, F } from "@/components/street-souk-ui";

const HOSTED_POLICY_URL = "https://ss-privacy-policy-theta.vercel.app/";

const sections = [
  {
    title: "1. Who we are",
    paragraphs: [
      "Street Souk Ltd operates the Street Souk app and is responsible for the personal information described in this policy. Our registered office is Street Souk Flagship Store, 10 Oba Adeyinka Oyekan Avenue, Ikoyi, Lagos. For privacy questions or requests, contact admin@streetsouk.com.",
    ],
  },
  {
    title: "2. Information we handle",
    paragraphs: [
      "Account and profile information: your email address, first and last name, username, bio, profile photo, and preferences such as email updates and push alerts. Your email is used to send your sign-in code and identify your account.",
      "Saved app information: vendors, schedule items, and products you save; your shopping cart; and festival map starting points or passport stamps. Some of this information is stored in your account and some is stored on your device.",
      "Tickets: when you check for or buy tickets, we use your verified account email to look up ticket orders. To place an order, the app sends the purchaser name, email, event, ticket selection, and reservation/order details to Jetron. A random device identifier is stored on your device and sent with ticket reservation requests to help Jetron process them.",
      "Payments: ticket payment takes place on a hosted checkout page. Street Souk does not receive or store full payment card numbers through the app. Jetron and the checkout/payment provider handle payment information under their own policies.",
      "Photos and camera: if you choose a profile picture, the selected image is uploaded to our Supabase storage provider and displayed as your profile image. If you use venue or passport scanning, the camera reads a QR code to set a map starting point or passport stamp. The app does not upload or save camera frames for these scans.",
      "Push alerts: if you enable festival alerts, we store a push notification token and your alert preference so we can deliver updates. You can turn alerts off in app settings or your device settings.",
      "Technical information: our app and service providers may process standard connection information needed to deliver requests, such as IP address, app/device details, and security or service logs.",
      "Location: the current app uses festival map data and scanned venue codes for route guidance. It does not currently read or store your device's GPS location.",
    ],
  },
  {
    title: "3. How we use information",
    paragraphs: [
      "We use information to create and secure accounts; show and maintain profiles; remember saved items and preferences; provide festival maps, event information, and ticket lookup or checkout; deliver alerts you request; answer support requests; maintain and protect the service; and meet legal obligations or resolve disputes.",
      "The app stores your sign-in session and some preferences or cached content on your device to keep the service working between visits.",
    ],
  },
  {
    title: "4. Service providers and sharing",
    paragraphs: [
      "We use Supabase for account authentication, profile and saved-item data, avatar storage, and app services. Jetron provides ticket event, reservation, order, checkout, and ticket lookup services. Zappie provides product and store information for the shop. Expo and Apple or Google provide parts of push notification delivery.",
      "These providers process information as needed to provide their services to Street Souk. They may process technical connection data when your device connects to them. Their own privacy policies also apply to information they handle. We may disclose information when required by law, to protect users or the service, or to address fraud, security, or legal claims.",
      "The app's current shop browsing requests product and menu information from Zappie; it does not send your profile name or email as part of those requests.",
    ],
  },
  {
    title: "5. Retention and deletion",
    paragraphs: [
      "We keep account information while your account is active and for as long as needed to provide the app, meet legal obligations, resolve disputes, and protect the service. You can request account deletion in Settings → Privacy → Delete account. Once completed, we delete your Street Souk account and associated app data, including profile information, saved items, push tokens, and profile images. Local app data is cleared from the device used to submit the request.",
      "Deleting a Street Souk account does not cancel or refund a ticket purchase. Jetron or its payment partners may retain ticket and transaction records for ticket delivery, customer support, accounting, legal, or fraud-prevention purposes. Contact the ticket provider about records they control. Provider backups or security logs may remain for a limited period under their retention practices.",
    ],
  },
  {
    title: "6. Your choices and rights",
    paragraphs: [
      "You can review and update profile information in the app, turn off optional email updates or push alerts, and control camera access through your device settings. You can ask us to access, correct, delete, or restrict the use of your personal information, or raise an objection, by emailing admin@streetsouk.com. We may need to verify your identity before completing a request.",
      "Where applicable, the Nigeria Data Protection Act 2023 provides additional rights, including access, correction, erasure, restriction, data portability, objection, and the right to complain to the Nigeria Data Protection Commission.",
    ],
  },
  {
    title: "7. Security",
    paragraphs: [
      "We use service providers and safeguards intended to protect information. No internet transmission or storage system can be guaranteed completely secure. Keep access to your device and email account secure, since email is used to sign in.",
    ],
  },
  {
    title: "8. Changes and contact",
    paragraphs: [
      "We may update this policy as the app or its data practices change. We will publish the latest version on this page and update the date below.",
      "Last updated: 11 December 2026. For privacy questions or requests, email admin@streetsouk.com.",
    ],
  },
];

export default function PrivacyPolicyScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={s.back}>
          <Ionicons name="arrow-back" size={22} color={C.paper} />
        </Pressable>
        <Text style={s.headerTitle}>PRIVACY</Text>
        <View style={s.spacer} />
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.kicker}>STREET SOUK / YOUR DATA</Text>
        <Text style={s.title}>PRIVACY POLICY</Text>
        <Text style={s.intro}>
          This policy explains what information Street Souk handles, why we use it, and the choices available to you.
        </Text>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL("mailto:admin@streetsouk.com")} style={s.contact}>
          <Ionicons name="mail-outline" size={18} color={C.ink} />
          <Text style={s.contactText}>PRIVACY QUESTIONS: ADMIN@STREETSOUK.COM</Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL(HOSTED_POLICY_URL)}
          style={s.hostedLink}
        >
          <Text style={s.hostedLinkText}>OPEN HOSTED PRIVACY POLICY</Text>
          <Ionicons name="open-outline" size={16} color={C.neon} />
        </Pressable>
        {sections.map((section) => (
          <View key={section.title} style={s.section}>
            <Text style={s.sectionTitle}>{section.title}</Text>
            {section.paragraphs.map((paragraph) => (
              <Text key={paragraph} style={s.paragraph}>{paragraph}</Text>
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { height: 72, borderBottomWidth: 2, borderBottomColor: C.line, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20 },
  back: { width: 40, height: 40, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  headerTitle: { color: C.neon, fontFamily: F.display, fontSize: 22 },
  spacer: { width: 40 },
  content: { padding: 24, paddingBottom: 54 },
  kicker: { color: C.muted, fontFamily: F.mono, fontSize: 10 },
  title: { color: C.neon, fontFamily: F.display, fontSize: 38, marginTop: 5 },
  intro: { color: C.paper, fontFamily: F.body, fontSize: 16, lineHeight: 23, marginTop: 14 },
  contact: { minHeight: 48, flexDirection: "row", gap: 9, alignItems: "center", justifyContent: "center", backgroundColor: C.neon, marginTop: 20, paddingHorizontal: 12 },
  contactText: { color: C.ink, fontFamily: F.mono, fontSize: 10, textAlign: "center" },
  hostedLink: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1, borderColor: C.line, marginTop: 9 },
  hostedLinkText: { color: C.neon, fontFamily: F.mono, fontSize: 10 },
  section: { borderTopWidth: 1, borderTopColor: C.line, marginTop: 24, paddingTop: 18 },
  sectionTitle: { color: C.neon, fontFamily: F.display, fontSize: 20, marginBottom: 10 },
  paragraph: { color: C.paper, fontFamily: F.body, fontSize: 15, lineHeight: 22, marginBottom: 12 },
});
