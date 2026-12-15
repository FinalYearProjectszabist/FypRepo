import { Ionicons } from '@expo/vector-icons';
import { Component, useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { AVAILABILITY, COMPATIBILITY, formatPkr } from '../lib/stations';
import { colors } from '../lib/theme';

/*
 * Search Results Map View / Map View (Module 2).
 *
 * Leaflet + OpenStreetMap inside a WebView — the same free map as the web app. Unlike Google Maps
 * it needs no API key (Google requires a billing account for one), so it works in Expo Go and in
 * our own APK. Pin colour = availability, incompatible stations are grey; tap a pin, then
 * "View details".
 */

const HTML = `<!doctype html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #map { margin: 0; height: 100%; background: #050a14; font-family: -apple-system, Roboto, sans-serif; }
  .tiles { filter: invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%); }
  .pin { width: 30px; height: 30px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: grid; place-items: center;
         box-shadow: 0 0 0 3px rgba(5,10,20,.85), 0 0 14px var(--c); background: var(--c); }
  .pin span { transform: rotate(45deg); color: #050a14; font: 800 12px sans-serif; }
  .me { width: 18px; height: 18px; border-radius: 50%; background: #22d3ee; border: 3px solid #050a14; box-shadow: 0 0 0 6px rgba(34,211,238,.25); }
  .leaflet-popup-content-wrapper, .leaflet-popup-tip { background: #0f1a2b; color: #e2e8f0; border: 1px solid rgba(255,255,255,.12); }
  .leaflet-popup-content { margin: 12px 14px; font-size: 13px; line-height: 1.35; }
  .leaflet-container a.leaflet-popup-close-button { color: #94a3b8; }
  .leaflet-control-attribution { background: rgba(5,10,20,.7) !important; color: #64748b !important; font-size: 9px; }
  .leaflet-control-attribution a { color: #94a3b8 !important; }
  .t { font-weight: 700; color: #fff; margin: 2px 0; } .m { color: #94a3b8; font-size: 12px; }
  .s { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; }
  button { margin-top: 8px; width: 100%; border: 0; border-radius: 8px; padding: 8px; font-weight: 700;
           background: linear-gradient(90deg,#10b981,#06b6d4); color: #050a14; }
</style></head><body><div id="map"></div><script>
  var map = L.map('map', { zoomControl: false, attributionControl: true }).setView([30.3753, 69.3451], 5);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, className: 'tiles', attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  var layer = L.layerGroup().addTo(map);
  function send(m) { window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
  window.setData = function (d) {
    layer.clearLayers();
    var pts = [];
    if (d.center) {
      pts.push(d.center);
      L.marker(d.center, { icon: L.divIcon({ className: '', html: '<div class="me"></div>', iconSize: [18, 18] }), interactive: false }).addTo(layer);
      if (d.radiusKm) L.circle(d.center, { radius: d.radiusKm * 1000, color: '#10b981', weight: 1, fillOpacity: 0.04, dashArray: '4 6' }).addTo(layer);
    }
    d.stations.forEach(function (s) {
      pts.push([s.lat, s.lng]);
      var icon = L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -28],
        html: '<div class="pin" style="--c:' + s.color + '"><span>' + s.free + '</span></div>' });
      L.marker([s.lat, s.lng], { icon: icon }).addTo(layer).bindPopup(
        '<div class="s" style="color:' + s.color + '">' + s.status + '</div>' +
        '<div class="t">' + s.name + '</div>' +
        (s.compat ? '<div class="s" style="color:' + s.compatColor + '">' + s.compat + '</div>' : '') +
        '<div class="m">' + s.info + '</div>' +
        '<button onclick="send({type:\\'open\\',id:' + s.id + '})">View details</button>');
    });
    if (pts.length) map.fitBounds(pts, { padding: [40, 40], maxZoom: 14 });
  };
  send({ type: 'ready' });
</script></body></html>`;

const COMPAT_COLOR = { COMPATIBLE: '#34d399', PARTIAL: '#fbbf24', INCOMPATIBLE: '#f87171' };
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function toMapData(stations, center, radiusKm) {
  return {
    center,
    radiusKm,
    stations: stations.map((s) => ({
      id: s.id,
      lat: s.latitude,
      lng: s.longitude,
      name: esc(s.name),
      free: s.availableChargers,
      color: s.compatibility === 'INCOMPATIBLE' ? '#475569' : AVAILABILITY[s.availability].color,
      status: `${AVAILABILITY[s.availability].label} · ${s.availableChargers}/${s.totalChargers} free`,
      compat: s.compatibility ? COMPATIBILITY[s.compatibility].label : null,
      compatColor: s.compatibility ? COMPAT_COLOR[s.compatibility] : null,
      info: esc(`★ ${Number(s.rating).toFixed(1)} · ${Number(s.maxPowerKw)} kW · from ${formatPkr(s.minPricePerKwh)}/kWh`),
    })),
  };
}

/** If this app build has no WebView (needs `eas build` again), show a note instead of crashing. */
class MapErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Ionicons name="map" size={34} color={colors.muted} />
        <Text style={{ color: colors.text, fontWeight: '700', marginTop: 10, textAlign: 'center' }}>Map is not available in this app build</Text>
        <Text style={{ color: colors.muted, marginTop: 4, textAlign: 'center' }}>
          Rebuild the APK (eas build --profile development --platform android) or open the app in Expo Go. The list view works.
        </Text>
      </View>
    );
  }
}

export default function StationMapView({ stations, center, radiusKm, onOpen }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);

  // Push the current results into the page whenever they change.
  useEffect(() => {
    if (!ready || !ref.current) return;
    const data = JSON.stringify(toMapData(stations, center, radiusKm));
    ref.current.injectJavaScript(`window.setData(${data}); true;`);
  }, [ready, stations, center, radiusKm]);

  const onMessage = (e) => {
    let msg;
    try {
      msg = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (msg.type === 'ready') setReady(true);
    if (msg.type === 'open') {
      const s = stations.find((x) => x.id === msg.id);
      if (s) onOpen(s);
    }
  };

  return (
    <View style={{ flex: 1, marginHorizontal: 12, marginBottom: 12, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg }}>
      <MapErrorBoundary>
        <WebView
          ref={ref}
          source={{ html: HTML, baseUrl: 'https://localhost/' }}
          originWhitelist={['*']}
          onMessage={onMessage}
          javaScriptEnabled
          domStorageEnabled
          style={{ flex: 1, backgroundColor: colors.bg }}
        />
      </MapErrorBoundary>
      <View pointerEvents="none" style={{ position: 'absolute', bottom: 10, left: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 10, backgroundColor: 'rgba(5,10,20,0.85)', padding: 8, borderRadius: 10 }}>
        {Object.entries(AVAILABILITY).map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: v.color }} />
            <Text style={{ color: colors.textSoft, fontSize: 11 }}>{v.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
