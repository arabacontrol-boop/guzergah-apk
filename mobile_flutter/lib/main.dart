import "dart:convert";
import "package:flutter/material.dart";
import "package:flutter_map/flutter_map.dart";
import "package:latlong2/latlong.dart";
import "package:http/http.dart" as http;
import "package:web_socket_channel/web_socket_channel.dart";
import "package:geolocator/geolocator.dart";
const API = "http://10.0.2.2:8000";
void main() => runApp(const YolApp());
class YolApp extends StatelessWidget {
  const YolApp({super.key});
  @override
  Widget build(BuildContext c) => MaterialApp(title: "Yol Arkadasi", theme: ThemeData(colorSchemeSeed: Colors.teal, useMaterial3: true), home: const AramaEkrani());
}
String sureFormat(int dk) { final g = dk ~/ 1440, h = (dk % 1440) ~/ 60, m = dk % 60; return (g > 0 ? "$g gun " : "") + "$h saat $m dakika"; }
class AramaEkrani extends StatefulWidget { const AramaEkrani({super.key}); @override State<AramaEkrani> createState() => _A(); }
class _A extends State<AramaEkrani> {
  List iller = []; String? kIl, kIlce, vIl, vIlce; List sonuclar = [];
  @override void initState() { super.initState(); http.get(Uri.parse("$API/api/iller")).then((r) { if (r.statusCode == 200) setState(() => iller = jsonDecode(utf8.decode(r.bodyBytes)) as List); }); }
  List<String> ilceler(String? il) { if (il == null) return []; final e = iller.where((x) => x["il"] == il); if (e.isEmpty) return []; return (e.first["ilceler"] as List).cast<String>(); }
  Future<void> ara() async { final u = Uri.parse("$API/api/ara?kalkis_il=" + Uri.encodeComponent(kIl ?? "") + "&varis_il=" + Uri.encodeComponent(vIl ?? "")); final r = await http.get(u); setState(() => sonuclar = jsonDecode(utf8.decode(r.bodyBytes)) as List); }
  @override Widget build(BuildContext c) => Scaffold(appBar: AppBar(title: const Text("Yol Arkadasi - 81 il")), body: ListView(padding: const EdgeInsets.all(12), children: [
    DropdownButtonFormField<String>(decoration: const InputDecoration(labelText: "Kalkis ili"), items: [for (final x in iller) DropdownMenuItem(value: x["il"] as String, child: Text(x["il"]))], onChanged: (v) => setState(() => kIl = v)),
    DropdownButtonFormField<String>(decoration: const InputDecoration(labelText: "Kalkis ilcesi"), items: [for (final x in ilceler(kIl)) DropdownMenuItem(value: x, child: Text(x))], onChanged: (v) => kIlce = v),
    DropdownButtonFormField<String>(decoration: const InputDecoration(labelText: "Varis ili"), items: [for (final x in iller) DropdownMenuItem(value: x["il"] as String, child: Text(x["il"]))], onChanged: (v) => setState(() => vIl = v)),
    DropdownButtonFormField<String>(decoration: const InputDecoration(labelText: "Varis ilcesi"), items: [for (final x in ilceler(vIl)) DropdownMenuItem(value: x, child: Text(x))], onChanged: (v) => vIlce = v),
    const SizedBox(height: 8), ElevatedButton(onPressed: ara, child: const Text("Tek dokunusla ara")),
    for (final s in sonuclar) Card(child: ListTile(title: Text("K: " + s["kalkis"] + " V: " + s["varis"]), subtitle: Text("" + s["sure"] + " - " + s["bos"].toString() + " koltuk - " + s["fiyat"].toString() + " TL"), onTap: () => Navigator.push(c, MaterialPageRoute(builder: (_) => DetayEkrani(id: s["id"]))))),
  ]));
}
class DetayEkrani extends StatefulWidget { final int id; const DetayEkrani({super.key, required this.id}); @override State<DetayEkrani> createState() => _D(); }
class _D extends State<DetayEkrani> { Map? d;
  @override void initState() { super.initState(); http.get(Uri.parse("$API/api/sefer/" + widget.id.toString())).then((r) => setState(() => d = jsonDecode(utf8.decode(r.bodyBytes)))); }
  @override Widget build(BuildContext c) {
    if (d == null) return const Scaffold(body: Center(child: CircularProgressIndicator()));
    final gz = (d!["guzergah"] as List).cast<String>(); final mo = (d!["molalar"] as List);
    return Scaffold(appBar: AppBar(title: const Text("Sefer detay")), body: ListView(padding: const EdgeInsets.all(12), children: [
      Text("Mesafe ve sure gostergesi", style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
      const SizedBox(height: 8), const Text("Guzergah:", style: TextStyle(fontWeight: FontWeight.bold)),
      for (int i = 0; i < gz.length; i++) Text((i + 1).toString() + ". " + gz[i]),
      const SizedBox(height: 8), const Text("Molalar:", style: TextStyle(fontWeight: FontWeight.bold)),
      for (final m in mo) Text("- tesis molasi"),
      const SizedBox(height: 8),
      Row(children: [Expanded(child: ElevatedButton(onPressed: () async { await http.post(Uri.parse("$API/api/rezervasyon"), headers: {"Content-Type": "application/json"}, body: jsonEncode({"trip_id": widget.id, "koltuk": 1})); if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Rezervasyon istegi gonderildi"))); }, child: const Text("Koltuk iste"))), const SizedBox(width: 8), Expanded(child: ElevatedButton(onPressed: () => Navigator.push(c, MaterialPageRoute(builder: (_) => CanliEkrani(id: widget.id))), child: const Text("Canli takip")))]),
    ]));
  }
}
class CanliEkrani extends StatefulWidget { final int id; const CanliEkrani({super.key, required this.id}); @override State<CanliEkrani> createState() => _C(); }
class _C extends State<CanliEkrani> {
  WebSocketChannel? ch; LatLng nokta = LatLng(39.9, 32.8); String kod = "";
  @override void initState() { super.initState(); ch = WebSocketChannel.connect(Uri.parse(API.replaceFirst("http", "ws") + "/ws/takip/" + widget.id.toString())); ch!.stream.listen((m) { try { final j = jsonDecode(m); setState(() => nokta = LatLng((j["lat"] as num).toDouble(), (j["lng"] as num).toDouble())); } catch (_) {} }); Geolocator.requestPermission(); }
  @override void dispose() { ch?.sink.close(); super.dispose(); }
  Future<void> konumGonder() async { final p = await Geolocator.getCurrentPosition(); ch?.sink.add(jsonEncode({"lat": p.latitude, "lng": p.longitude})); setState(() => nokta = LatLng(p.latitude, p.longitude)); }
  Future<void> paylas() async { final r = await http.post(Uri.parse("$API/api/paylas/" + widget.id.toString())); setState(() => kod = jsonDecode(r.body)["kod"]); }
  Future<void> sos() async { await http.post(Uri.parse("$API/api/sos"), headers: {"Content-Type": "application/json"}, body: jsonEncode({"trip_id": widget.id})); if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("SOS gonderildi"))); }
  @override Widget build(BuildContext c) => Scaffold(appBar: AppBar(title: const Text("Canli takip")), body: Column(children: [
    Expanded(child: FlutterMap(options: MapOptions(initialCenter: nokta, initialZoom: 10), children: [TileLayer(urlTemplate: "https://tile.openstreetmap.org/{z}/{x}/{y}.png"), MarkerLayer(markers: [Marker(point: nokta, width: 40, height: 40, child: const Icon(Icons.directions_bus, color: Colors.red, size: 36))])])),
    Padding(padding: const EdgeInsets.all(8), child: Wrap(spacing: 8, children: [ElevatedButton(onPressed: konumGonder, child: const Text("Konumumu gonder")), ElevatedButton(onPressed: paylas, child: const Text("Ebeveyn linki al")), ElevatedButton(style: ElevatedButton.styleFrom(backgroundColor: Colors.red), onPressed: sos, child: const Text("SOS"))])),
    if (kod.isNotEmpty) Padding(padding: const EdgeInsets.all(8), child: Text("Takip kodu: " + kod)),
  ]));
}