// ===== APELIDOS DE SERVIDOR - NS PLAYER =====
// O cliente digita só o apelido (ex.: atmos) no campo "Servidor".
// Coloque aqui o endereço real (DNS e porta) que o master passou.
// Pode ter quantos apelidos quiser, um por linha. Apelido sempre em minúsculas.

window.NS_SERVIDORES = {
  "atmos": "http://guecdn.online:80",
  // "outro": "http://outro-dns.com:80",
};

// OPCIONAL: link de um arquivo .json na internet com a mesma tabela, por exemplo:
//   { "atmos": "http://dns-novo.com:8080" }
// Se preenchido, o app busca esse arquivo a cada login. Assim, quando o master
// trocar o DNS, basta editar o arquivo online, sem mandar um app novo aos clientes.
// Se o arquivo estiver fora do ar, o app usa a tabela acima.
window.NS_SERVIDORES_URL = "https://ns-stream.github.io/servidores.json";

// ===== AVISOS DA NS NA TELA INICIAL (opcional) =====
// Link de um arquivo .json online com os avisos. Você edita o arquivo e todos os apps
// mostram os avisos em até 30 minutos, sem precisar gerar versão nova. Exemplo do arquivo:
// [
//   { "id": "promo-dez", "tipo": "promo", "texto": "Promoção: 3 meses por R$ 85",
//     "detalhe": "Só até 15/12. Chame no WhatsApp.", "link": "whatsapp", "botao": "Quero", "ate": "2026-12-15" },
//   { "id": "manut-1", "tipo": "aviso", "texto": "Manutenção no servidor hoje às 23h", "ate": "2026-11-25" },
//   { "id": "jogo-bahia", "tipo": "jogo", "texto": "Hoje tem Bahia x Vitória às 21h30", "detalhe": "Canal 5 - Esportes HD", "ate": "2026-11-26" }
// ]
// tipo: "promo" (verde), "aviso" (amarelo) ou "jogo" (vermelho). "ate" = último dia que aparece.
// link: "whatsapp" (abre o seu WhatsApp) ou um endereço https. O cliente pode fechar cada aviso no X.
window.NS_AVISOS_URL = "https://ns-stream.github.io/avisos.json";

// ===== PAINEL NS (Supabase) =====
// Supabase > Project Settings > API. Use só a "anon public" (NUNCA a service_role).
// Enquanto estiver vazio, o app mostra o MAC e a chave, mas não busca nada no painel.
window.NS_SUPABASE_URL = "https://jdcbwbbjyvodvrvjmfgx.supabase.co";
window.NS_SUPABASE_KEY = "sb_publishable_baDq6wy16sZAhEj5DtUM1A_ivzOScLN";
