import 'dart:async';
import 'dart:js_interop';

import 'package:web/web.dart' as web;

/// Tablette ou téléphone (Android, iPhone, iPad) utilisé comme caisse.
bool get _mobile => RegExp('Android|iPhone|iPad|iPod|Mobile').hasMatch(web.window.navigator.userAgent);

/// Imprime un ticket depuis la caisse, qu'elle soit un ordinateur, une
/// tablette ou un téléphone (section 4.6).
/// - Ordinateur : iframe cachée. Avec Chrome lancé en `--kiosk-printing`, le
///   ticket part directement sur l'imprimante thermique, sans confirmation.
/// - Tablette / téléphone : le ticket est imprimé depuis la page elle-même
///   (les navigateurs mobiles impriment mal les iframes) ; la fenêtre
///   d'impression d'Android s'ouvre avec l'imprimante thermique (service
///   d'impression RawBT ou celui du fabricant, en Bluetooth ou USB) : un
///   seul geste sur « Imprimer ».
Future<bool> imprimerHtml(String html) => _mobile ? _imprimerDansLaPage(html) : _imprimerIframe(html);

Future<bool> _imprimerIframe(String html) async {
  final iframe = web.document.createElement('iframe') as web.HTMLIFrameElement;
  iframe.style
    ..position = 'fixed'
    ..right = '0'
    ..bottom = '0'
    ..width = '0'
    ..height = '0'
    ..border = '0';
  final charge = Completer<void>();
  iframe.onload = ((web.Event _) {
    if (!charge.isCompleted) charge.complete();
  }).toJS;
  iframe.srcdoc = html.toJS;
  web.document.body!.append(iframe);
  await charge.future.timeout(const Duration(seconds: 5), onTimeout: () {});
  iframe.contentWindow?.focus();
  iframe.contentWindow?.print();
  Timer(const Duration(seconds: 60), () => iframe.remove());
  return true;
}

Future<bool> _imprimerDansLaPage(String html) async {
  final doc = web.DOMParser().parseFromString(html.toJS, 'text/html');
  final css = doc.querySelector('style')?.textContent ?? '';
  final style = web.document.createElement('style')
    ..textContent = '#mrd-ticket { display: none; }\n'
        '@media print {\n'
        '  body > *:not(#mrd-ticket) { display: none !important; }\n'
        '  html, body { background: #fff !important; overflow: visible !important; height: auto !important; position: static !important; }\n'
        '  #mrd-ticket { display: block; }\n'
        '$css\n'
        '}';
  final ticket = web.document.createElement('div')
    ..id = 'mrd-ticket'
    ..innerHTML = doc.body?.innerHTML ?? ''.toJS;
  web.document.head!.append(style);
  web.document.body!.append(ticket);
  void retirer() {
    style.remove();
    ticket.remove();
  }

  // Laisse le temps au logo de se charger.
  await Future<void>.delayed(const Duration(milliseconds: 300));
  var retire = false;
  web.window.addEventListener(
    'afterprint',
    ((web.Event _) {
      if (retire) return;
      retire = true;
      Timer(const Duration(seconds: 1), retirer);
    }).toJS,
    web.AddEventListenerOptions(once: true),
  );
  web.window.print();
  Timer(const Duration(minutes: 2), () {
    if (!retire) {
      retire = true;
      retirer();
    }
  });
  return true;
}
