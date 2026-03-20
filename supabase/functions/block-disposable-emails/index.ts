// Supabase Auth Hook — before_user_created
// Blocks disposable / temporary email addresses from signing up.
//
// Deploy:
//   npx supabase functions deploy block-disposable-emails
//
// Wiring (Supabase Dashboard → Auth → Hooks → before_user_created):
//   Type: HTTP request
//   URL:  https://<project-ref>.supabase.co/functions/v1/block-disposable-emails
//
// Secret:
//   1. In the dashboard, set a Hook Secret and copy it.
//   2. npx supabase secrets set HOOK_SECRET=<paste-secret-here>
//   Supabase will send: Authorization: Bearer <HOOK_SECRET>

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const DISPOSABLE_DOMAINS = new Set([
  // ── Mailinator family ─────────────────────────────────────────────────────
  'mailinator.com','mailinater.com','mailinator2.com','mailinator0.com',
  'mailinator.net','mailinator.org','mailnull.com','mailexpire.com',
  // ── Guerrilla Mail family ─────────────────────────────────────────────────
  'guerrillamail.com','guerrillamail.net','guerrillamail.org',
  'guerrillamail.de','guerrillamail.biz','guerrillamail.info',
  'guerrillamailblock.com','grr.la','spam4.me',
  // ── TempMail / 10min Mail ─────────────────────────────────────────────────
  'temp-mail.org','tempmail.com','tempmail.net','tempmail.io',
  'temp-mail.io','tempmail.de','tempr.email','tempemail.net',
  '10minutemail.com','10minutemail.net','10minutemail.org','10minutemail.pl',
  '10minemail.com','10mail.org','emailondeck.com',
  // ── Yopmail family ────────────────────────────────────────────────────────
  'yopmail.com','yopmail.fr','yopmail.net','cool.fr.nf','jetable.fr.nf',
  'nospam.ze.tc','nomail.xl.cx','mega.zik.dj','speed.1s.fr',
  'courriel.fr.nf','moncourrier.fr.nf','monemail.fr.nf','monmail.fr.nf',
  // ── Trashmail family ──────────────────────────────────────────────────────
  'trashmail.com','trashmail.at','trashmail.io','trashmail.me',
  'trashmail.net','trashmail.org','trashmail.xyz','trashmailer.com',
  'trash-mail.at','trashinbox.com',
  // ── Spamgourmet ───────────────────────────────────────────────────────────
  'spamgourmet.com','spamgourmet.net','spamgourmet.org',
  'spamcowboy.com','spamcowboy.net','spamcowboy.org',
  'spamfree24.org','spamfree24.de','spamfree24.eu','spamfree24.info',
  'spamfree24.net','spamfree.eu',
  // ── Throwaway ─────────────────────────────────────────────────────────────
  'throwam.com','throwam.net','throwaway.email','throw.email','throam.com',
  // ── Dispostable ───────────────────────────────────────────────────────────
  'dispostable.com','disposemail.com','disposableemailaddresses.com',
  'disposablemail.com','disposable.com',
  // ── Shark Mail ────────────────────────────────────────────────────────────
  'sharklasers.com',
  // ── Mailnesia / Nada ──────────────────────────────────────────────────────
  'mailnesia.com','mailseal.de','mailslite.com',
  'nada.email','nadaemail.com','getnada.com',
  // ── Fakeinbox / Getairmail ────────────────────────────────────────────────
  'fakeinbox.com','getairmail.com','fakemail.fr',
  // ── Maildrop / Burner ─────────────────────────────────────────────────────
  'maildrop.cc','burnermail.io',
  // ── AnonBox ───────────────────────────────────────────────────────────────
  'anonbox.net','anonymbox.com','anonymail.dk',
  // ── Misc ──────────────────────────────────────────────────────────────────
  'binkmail.com','bobmail.info','chammy.info','chogmail.com',
  'clrmail.com','crapmail.org','deadaddress.com','deadletter.ga',
  'discardmail.com','discardmail.de','discard.email','dodgeit.com',
  'dodgit.com','donemail.ru','dumpmail.de','dumpyemail.com',
  'emailfake.com','emailias.com','emailinfive.com','emailtemporario.com.br',
  'emailtmp.com','emailto.de','emailtrash.net',
  'fakemailgenerator.com','filzmail.com','fizmail.com',
  'frapmail.com','front14.org','fuckingduh.com','garbagemail.org',
  'get1mail.com','getonemail.com','getonemail.net','ghosttexter.de',
  'haltospam.com','hartbot.de','hatespam.org','herp.in',
  'hidemail.de','hidzz.com','hochsitze.com',
  'ieatspam.eu','ieatspam.info','iheartspam.org','imails.info',
  'inboxalias.com','incognitomail.com','incognitomail.net','incognitomail.org',
  'insorg.org','internet-e-mail.de','jnxjn.com','junk.to','junkenmail.com',
  'junkmail.com','kasmail.com','klassmaster.com','klzlk.com','koszmail.pl',
  'kurzepost.de','letthemeatspam.com',
  'mail-filter.com','mail-temporaire.fr','mail333.com','mailbidon.com',
  'mailbiz.biz','mailblocks.com','mailbucket.org','mailcat.biz',
  'mailcatch.com','mailde.at','mailde.de','maileater.com','mailed.ro',
  'mailf5.com','mailforspam.com','mailfree.ga','mailfreeonline.com',
  'mailguard.me','mailhazard.com','mailhazard.us','mailimate.com',
  'mailin8r.com','mailismagic.com','mailme24.com','mailmod.com',
  'mailnew.com','mailpick.biz','mailproxy.me','mailquack.com',
  'mailrock.biz','mailscrap.com','mailshell.com','mailsiphon.com',
  'mailspam.me','mailspam.xyz','mailsuck.com','mailtemp.info',
  'mailtemporaire.com','mailtemporaire.fr','mailtrash.net','mailtv.net',
  'mailueberfall.de','mailworks.org','mbx.cc',
  'meltmail.com','messagebeamer.de','mezimages.net','mintemail.com',
  'mockmyid.com','mohmal.com','mt2009.com','mt2014.com',
  'myalias.pw','mycleaninbox.net','mymail-in.net','mytemp.email',
  'mytrashmail.com','neomailbox.com','nepwk.com','nervmich.net',
  'netlabsolutions.com','netzidiot.de','neverbox.com','nice-4u.com',
  'no-spam.hu','no-spam.ws','nosp.am',
  'nospam4.us','nospamfor.us','nospammail.net','nospamthanks.info',
  'notmailinator.com','nowhere.org','nowmymail.com','nukemailbox.com',
  'objectmail.com','oneoffemail.com','oneoffmail.com','onewaymail.com',
  'opayq.com','otherinbox.com','outlawspam.com','owlpic.com',
  'pancakemail.com','papierkorb.me','pjjkp.com','plexolan.de',
  'pookmail.com','pop3.xyz','privy-mail.com','privy-mail.de',
  'proxymail.eu','prtnx.com','putthisinyourspamdatabase.com',
  'quickinbox.com','rcpt.at','recyclemail.dk','regbypass.com',
  'rejectmail.com','reliable-mail.com','rklips.com','rklips.org',
  'rmqkr.net','rppkn.com','runningcircles.com',
  'safe-mail.ga','safetymail.info','safetypost.de','saynotospams.com',
  'selfdestructingmail.com','sendspamhere.com','sharedmailbox.org',
  'shiftmail.com','shortmail.net','skeefmail.com',
  'slopsbox.com','slushmail.com','smashmail.de','snakemail.com',
  'sneakemail.com','sneakmail.de','snkmail.com','sofimail.com',
  'sogetthis.com','soioa.com','soodonims.com',
  'spam.la','spam.org.tr','spam.su',
  'spambox.info','spambox.me','spambox.org','spambox.us',
  'spamcero.com','spamcon.org','spamcorptastic.com',
  'spamday.com','spamdecoy.net','spamedus.com','spamex.com',
  'spamgoes.in','spamherelots.com','spamhole.com','spamify.com',
  'spaml.com','spaml.de','spammotel.com','spamobox.com',
  'spamoff.de','spamspot.com','spamthis.co.uk','spamthisplease.com',
  'spamtroll.net','spoofmail.de',
  'stuffmail.de','super-auswahl.de','supergreatmail.com','suremail.info',
  'sweetxxx.de','tafmail.com','teewars.org','teleworm.com','teleworm.us',
  'temp-mail.com','temp-mail.de','tempail.com','tempalias.com',
  'tempemailaddress.com','tempemails.net','tempinbox.com','tempinbox.co.uk',
  'temporamail.net','temporaryemail.net','temporaryemail.us',
  'temporaryforwarding.com','temporaryinbox.com','temporarymailaddress.com',
  'thisisnotmyrealemail.com','thismail.net',
  'tilien.com','tmailinator.com','toiea.com','toomail.biz',
  'tradermail.info','trash-amil.com','trash2009.com','trash2010.com',
  'trashdevil.com','trashdevil.de','trbvm.com','turual.com',
  'twinmail.de','tyldd.com','uggsrock.com','umail.net',
  'unmail.ru','uroid.com','venompen.com','veryrealemail.com',
  'vomoto.com','wanfear.com','webemail.me','wegwerfmail.de',
  'wegwerfmail.net','wegwerfmail.org','whyspam.me','wilemail.com',
  'wmail.cf','writeme.us','wronghead.com','wuzupmail.net',
  'xagloo.com','xemaps.com','xents.com','xmaily.com','xoxy.net',
  'xyzfree.net','yapped.net','ypmail.webarnak.fr.eu.org',
  'yuurok.com','z1p.biz','za.com','zehnminutenmail.de',
  'zetmail.com','zippymail.info','zoemail.net','zoemail.org','zomg.info',
]);

function isDisposable(email: string): boolean {
  const parts = email.toLowerCase().trim().split('@');
  if (parts.length !== 2) return false;
  return DISPOSABLE_DOMAINS.has(parts[1]);
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  // ── Secret verification ────────────────────────────────────────────────────
  const hookSecret = Deno.env.get('HOOK_SECRET');
  if (hookSecret) {
    const authHeader = req.headers.get('authorization') ?? '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (token !== hookSecret) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
  }

  try {
    const payload = await req.json();

    // Supabase sends the user object under payload.user
    const email: string = payload?.user?.email ?? '';

    // No email (e.g. phone/OAuth sign-up) — allow through
    if (!email) {
      return new Response(JSON.stringify({}), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (isDisposable(email)) {
      // Return 4xx with error object — Supabase reads http_code to reject
      return new Response(
        JSON.stringify({
          error: {
            http_code: 422,
            message: "Temporary and disposable email addresses aren't allowed. Please use your real email.",
          },
        }),
        {
          status: 422,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Allow the sign-up
    return new Response(JSON.stringify({}), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
