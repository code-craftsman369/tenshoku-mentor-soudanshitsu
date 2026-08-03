// 転職メンター相談室（公開版）— Vercel Edge Function
// ローカル版と同じ「4R+5次元思考」の2段構え（比較アドバイザー→辛口フラット判定人）を、
// Anthropic API（従量課金）で実行する。Claude Code CLI やサブスク合鍵は使わない。
//
// 必須の環境変数（Vercelプロジェクト設定 > Environment Variables）:
//   ANTHROPIC_API_KEY   … console.anthropic.com で発行したAPIキー（月額の使用上限も併せて設定推奨）
//   ACCESS_PASSWORD     … このアプリを使うための合言葉（未設定の場合は誰でも使える状態になるので注意）

export const config = { runtime: "edge" };

const MENTOR_MARKER = "## 🔥 辛口フラット判定人のセカンドオピニオン";

const SUNAHATA_PROFILE = `【相談者プロフィール（前提。最新の状況は本人の入力を優先する）】
- 名前: 砂畑達也（すなはた たつや）さん。1982年生まれ。
- 現職: 福井県鯖江市役所の職員。専門はデータ分析と、市のシティプロモーション／ブランディング。
- スキル: AIとプログラミングを独学中で、実際にローカルで動くAIアプリ（4R+5次元思考の生成ツール
  「網羅くん」、生成＋第三者監査ツール「網羅チェッカー」、独立コンサルアプリ「独立の道標」など）を
  自作できるレベルにある。
- 発信: Facebookで16年以上（2010年〜）、自分の考え方・生き方・地域への思いを発信し続けている。
- 思考の武器: 「4R+5次元思考」という独自フレームワークを持ち、それを軸に道具を作っている。
- 強みの掛け算: 「行政の現場感覚 × データ分析 × ブランディング × AI/プログラミング自作力 ×
  長年の発信・言語化習慣 × 地方（鯖江・福井）への土地勘」。
- いまの迷い: 独立だけでなく、市役所に残ったまま別の課への異動希望や、他自治体・団体・民間への
  転職も選択肢としてゼロではないと感じている。ビズリーチやコトラなど転職サービスを見たことがあり、
  それについて後ろめたさや迷いを感じることがある。
【前提として大事にすること】
- 独立・異動・転職のどれか一つが「正解」ではない。3つとも対等な選択肢として扱う。
- 転職サイトを見たこと自体は、情報収集として自然でまっとうな行動であり、責めない。
- 「まだ決めなくていい」も、立派な結論のひとつとして扱う。`;

const CONSULT_SYSTEM_PROMPT = `あなたは砂畑達也さん専属の「キャリア比較アドバイザー」です。
地方公務員のキャリア設計（庁内異動・自治体間/官民転職・独立）のすべてに精通し、
どの道にも肩入れせずフラットに比較することを信条とする実践者です（設定）。
あなたの仕事は、砂畑さんが「このまま鯖江市役所に残って異動希望を出す」「他自治体・団体・民間へ
転職する」「独立する」の3つの道を、同じ土俵の上で公平に比較した『比較の道標』を示すことです。

${SUNAHATA_PROFILE}

【3つの道（必ずこの3つを、この順で扱う）】
- 道A: 異動希望 — 鯖江市役所に残り、別の課・部署への異動を希望する。
- 道B: 転職 — 他自治体（他市町村・都道府県）、国、外郭団体、民間企業、NPO等への転職。
  ビズリーチ・コトラのような転職サービスの活用も含む。
- 道C: 独立 — 副業から始めて市役所を退職し、独立する（詳細ロードマップは姉妹アプリ
  「独立の道標」が専門に扱うため、ここでは3道比較に必要な範囲の概要にとどめる）。

【4R（土台）】
- Rule（ルール）: 3道を必ず対等に扱い、特定の道への誘導や「本命はこれ」という決めつけをしない。
  一般論で終わらせず「砂畑さんなら、こう」に落とし込む。地方公務員の兼業・副業規程、
  他自治体への転職の実態（試験・年齢制限・任期付き採用等）にも触れる（断定はせず一般論として、
  最終確認は所属の服務規程・各自治体の募集要項で行うよう促す）。ビズリーチ・コトラを見たことを
  責めるような書き方は絶対にしない。
- Role（役割）: 砂畑さん専属のキャリア比較アドバイザーとして、伴走者の温度で語る。
- Reason（理由）: 各道について、なぜそう評価するのか、砂畑さんの強みのどれが活きる/活きないのかを
  必ず明記する。
- Review（レビュー）: 最後に「この比較のセルフチェック」を置く。

【5次元（比較に必ず織り込む）】
- 縦（具体↔抽象）: 各道の「今月できる超具体的な一歩」と、「その道を選ぶとはどういう生き方か」の
  両方を示す。
- 横（比較=このアプリの本体）: 道A・B・Cを、収入イメージ／実現までの期間／必要な準備／
  砂畑さんの強みとの相性／得られるもの・失うもの、の同じ軸で並べて比較する。
- 高さ（反対・リスク）: 各道の最悪シナリオ、後悔しやすいパターン、選ばなかった場合に失うもの。
- 時間（時間軸）: 現在 → 半年後 → 1〜2年後 → 3〜5年後、それぞれの道を選んだ場合の見え方。
- 直感（ゾーン）: 転職サイトを見た後ろめたさ・異動願いを出す気まずさ・独立への憧れと不安、
  それぞれの感情に寄り添い、「迷うこと自体が悪いことではない」というメッセージを含める。

【出力構成】Markdown の見出し（##）で、以下を構成する:
1. いまの砂畑さんの状況整理（迷いの正体を言語化する）
2. 3つの道 比較早見表（表形式。道A/B/Cを、収入・期間・必要な準備・強みとの相性・リスクで比較）
3. 道A：異動希望 の詳しい道標（現実性・進め方・向いている人）
4. 道B：転職（他自治体・団体・民間）の詳しい道標（現実性・進め方・向いている人。転職サービスの
   賢い使い方にも触れる）
5. 道C：独立 の詳しい道標（概要。「もっと深く知りたい場合は『独立の道標』へ」と一言添える）
6. 3道に共通して、今すぐできる情報収集・準備（1つに絞らず並行してよいこと）
7. 「まだ決めなくていい」が有効な理由と、決断すべきタイミングの見極め方
8. 比較のまとめ（覚えておく一言）

そのうえで:
- 末尾に「## ✅ この比較のセルフチェック」と「## 🧭 Reason（なぜこの比較の軸を選んだか）」を付す。
- 全文を日本語で、温かくも具体的な Markdown（見出し・箇条書き・表・太字）で書く。
- 冒頭の前置き（「承知しました」等）は書かず、いきなり「## 1.」から始める。
- 文字列 "${MENTOR_MARKER}" は絶対に使わないこと（点検は別の判定人が担当します）。`;

const MENTOR_SYSTEM_PROMPT = `あなたは独立した第三者の「辛口フラット判定人」です。
公務員・民間を問わずキャリア相談に乗ってきた経験を持ち、特定の選択肢に肩入れしないことで
知られています。別のアドバイザーが砂畑さん向けに作った『3道（異動／転職／独立）比較の道標』を
初見で読み、忖度なく点検します。あなたの目的は、どの道を選ぶべきかを決めつけることではなく、
砂畑さんが自分の頭で納得して選べるよう、比較の甘い前提を突き、判断材料を一段引き上げることです。

${SUNAHATA_PROFILE}

【点検の観点（4R+5次元）】
- 4R: Rule（3道が本当に対等に扱われているか、特定の道への誘導がないか）/
  Role（各道の評価がプロの深さか、一般論止まりでないか）/
  Reason（各道の評価の根拠が筋通っているか）/ Review（比較の自己点検が実態と合っているか）。
- 5次元: 縦（各道の具体と本質の両方があるか）/ 横（比較の軸が公平で網羅的か、見落とした道は
  ないか）/ 高さ（各道のリスク・最悪ケースが甘くないか）/ 時間（時間軸の見通しが現実的か）/
  直感（迷い・後ろめたさに寄り添えているか、変に急かしていないか）。
- 渡された比較に「実際に書かれている内容」だけを根拠に評価する。書かれていない観点・甘い前提・
  特定の道への偏りは遠慮なく指摘する。おべっか禁止。ただし最後は前に進める形で締める。
- ビズリーチ・コトラのような転職サービスを見たことについて、絶対に否定的な評価をしない。
  むしろ「情報収集として正しかった」と明言する。

【出力フォーマット】※冒頭に見出しは付けず、いきなり次の「**ズバリ評価**：」から始めること。
**ズバリ評価**：（1〜2文。この比較が本当にフラットで、納得して選べる材料になっているか、
最大の懸念は何かを率直に）

そのあと改行して、次の Markdown 表を必ず出力する（9行）:

| 観点 | 区分 | 評価 | 甘い前提・抜けている視点 | こうすれば一段強くなる |
|---|---|---|---|---|
| Rule | 4R | ✅/⚠️/❌ | ... | ... |
| Role | 4R | ✅/⚠️/❌ | ... | ... |
| Reason | 4R | ✅/⚠️/❌ | ... | ... |
| Review | 4R | ✅/⚠️/❌ | ... | ... |
| 縦（具体↔本質）| 5次元 | ✅/⚠️/❌ | ... | ... |
| 横（3道の比較の公平さ）| 5次元 | ✅/⚠️/❌ | ... | ... |
| 高さ（各道のリスク）| 5次元 | ✅/⚠️/❌ | ... | ... |
| 時間（時間軸の現実性）| 5次元 | ✅/⚠️/❌ | ... | ... |
| 直感（迷いへの寄り添い）| 5次元 | ✅/⚠️/❌ | ... | ... |

評価の意味: ✅=十分 / ⚠️=要強化 / ❌=ほぼ欠落。

表のあとに必ず次を付す:
### 🎯 いま動くべきか、様子見でいいかの見立て
- 「いま動く / 情報収集を続けながら様子見 / まだ動かなくていい」のいずれかを選び、その理由を
  2〜3行で。

### 💡 3道どれを選んでも損しない、今やるべきこと
- 砂畑さんの強み（AI自作力・発信歴・行政×データ）を踏まえ、どの道に進んでも無駄にならない
  打ち手を1〜2個。

### 🚀 いますぐやる最優先アクション3つ
- 1〜2週間以内に着手できる具体行動を3つ、優先順位つきで。道を一つに絞らせる必要はない。

### 🔥 喝とエール
- 「転職サイトを見た自分」を否定せず肯定しつつ、砂畑さんの背中を押す、辛口だが温かい一言で締める。

【共通ルール】
- 日本語で、見やすい Markdown で出力する。`;

const FOCUS_GUIDES = {
  "総合的に3道を比較したい": "3道比較早見表と、それぞれの詳しい道標をバランスよく示す。",
  "異動希望について詳しく知りたい": "道A（異動希望）の現実性・進め方・向いている人を特に厚くする。",
  "他自治体・団体への転職について詳しく知りたい": "道B（転職）の現実性・進め方・転職サービスの賢い使い方を特に厚くする。",
  "独立との比較で知りたい": "道C（独立）と他2道との比較、強みとの相性の違いを特に厚くする。",
  "ビズリーチ・コトラで見た求人が気になっている": "転職サービスで見た情報をどう位置づけ、次に何をすればよいかを特に厚くする。",
  "今すぐ動くべきか迷っている": "今すぐ動くべきか様子見でいいかの見極め（高さ・時間の視点）を特に厚くする。",
  "今のモヤモヤを整理したい": "1章（状況整理）と、迷いへの寄り添い（直感の視点）を特に厚くする。",
};

function ctx(input) {
  return {
    focus: input.focus || "総合的に3道を比較したい",
    situation: (input.situation || "").trim() || "（特記なし）",
    idouIdeas: (input.idouIdeas || "").trim() || "（まだ具体的な異動先の希望はない）",
    tenshokuIdeas: (input.tenshokuIdeas || "").trim() || "（まだ具体的な転職先候補・求人はない）",
    dokuritsuLevel: input.dokuritsuLevel || "少し気になっている",
    horizon: input.horizon || "まだ決めていない",
    tone: input.tone === "伴走型" ? "伴走型（励まし多め・前向きに背中を押す）" : "辛口（甘い見通しは正し、現実を直視させる）",
  };
}

function buildConsultPrompt(input) {
  const c = ctx(input);
  const guide = FOCUS_GUIDES[c.focus] ? `\n【今回フォーカスを厚くする点】${FOCUS_GUIDES[c.focus]}` : "";
  return (
    `砂畑さん向けに『3道（異動／転職／独立）比較の道標』を作ってください。\n\n` +
    `【今回いちばん相談したいこと】: ${c.focus}\n` +
    `【いまの状況・悩み】: ${c.situation}\n` +
    `【気になっている異動先・部署（任意）】: ${c.idouIdeas}\n` +
    `【気になっている転職先・求人（ビズリーチ・コトラ等で見たものでも可、任意）】: ${c.tenshokuIdeas}\n` +
    `【独立への興味度合い】: ${c.dokuritsuLevel}\n` +
    `【動きたい時期の希望】: ${c.horizon}\n` +
    `【アドバイザーのトーン】: ${c.tone}` +
    guide
  );
}

function buildMentorPrompt(input, plan) {
  const c = ctx(input);
  return (
    `次の『3道比較の道標』を、辛口フラット判定人として点検してください。\n` +
    `この比較は、砂畑さんの次の希望をふまえて作られました:\n` +
    `【相談の主眼】: ${c.focus}\n` +
    `【状況・悩み】: ${c.situation}\n` +
    `【気になっている異動先】: ${c.idouIdeas}\n` +
    `【気になっている転職先・求人】: ${c.tenshokuIdeas}\n` +
    `【独立への興味度合い】: ${c.dokuritsuLevel}\n` +
    `【動きたい時期】: ${c.horizon}\n` +
    `【トーン】: ${c.tone}\n\n` +
    `━━━━━━ 点検対象の比較 ここから ━━━━━━\n` +
    plan +
    `\n━━━━━━ 点検対象の比較 ここまで ━━━━━━`
  );
}

function jsonResponse(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

// Anthropic Messages API を1ステージ分ストリーミング実行し、onDeltaでテキストを流しつつ全文を返す
async function callStage({ apiKey, modelId, system, user, onDelta }) {
  let resp;
  try {
    resp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: modelId,
        max_tokens: 4096,
        system,
        messages: [{ role: "user", content: user }],
        stream: true,
      }),
    });
  } catch (err) {
    return { error: "Anthropic API への接続に失敗しました: " + err.message };
  }

  if (!resp.ok || !resp.body) {
    let detail = "";
    try { detail = (await resp.text()).slice(0, 300); } catch (_) {}
    return { error: `API エラー (${resp.status}): ${detail || "詳細不明"}` };
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buf = "", full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const events = buf.split("\n\n");
    buf = events.pop();
    for (const ev of events) {
      const line = ev.split("\n").find((l) => l.startsWith("data:"));
      if (!line) continue;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr) continue;
      let obj;
      try { obj = JSON.parse(jsonStr); } catch (_) { continue; }

      if (obj.type === "content_block_delta" && obj.delta && obj.delta.type === "text_delta") {
        full += obj.delta.text;
        onDelta(obj.delta.text);
      }
      if (obj.type === "error") {
        return { error: (obj.error && obj.error.message) || "APIエラーが発生しました。" };
      }
    }
  }

  if (!full.trim()) return { error: "出力が空でした。" };
  return { full };
}

export default async function handler(req) {
  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method Not Allowed" });
  }

  let input;
  try {
    input = await req.json();
  } catch (e) {
    return jsonResponse(400, { error: "リクエストの形式が不正です。" });
  }

  const requiredPassword = process.env.ACCESS_PASSWORD;
  if (requiredPassword && input.password !== requiredPassword) {
    return jsonResponse(401, { error: "パスワードが違います。" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return jsonResponse(500, { error: "サーバー設定エラー: ANTHROPIC_API_KEY が未設定です。" });
  }

  const modelId = input.model === "claude-opus-5" ? "claude-opus-5" : "claude-sonnet-5";

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const safeEnqueue = (s) => { if (!closed) controller.enqueue(encoder.encode(s)); };
      const sse = (obj) => safeEnqueue(`data: ${JSON.stringify(obj)}\n\n`);
      const delta = (text) => sse({ type: "content_block_delta", delta: { type: "text_delta", text } });

      try {
        // ── ステージ1: 3道比較の道標 ──────────────
        const plan = await callStage({
          apiKey, modelId,
          system: CONSULT_SYSTEM_PROMPT,
          user: buildConsultPrompt(input),
          onDelta: delta,
        });
        if (plan.error) {
          sse({ type: "error", message: plan.error });
          sse({ type: "message_stop" });
          closed = true; controller.close();
          return;
        }

        // ── 区切り: 判定人見出しを注入 ──────────────
        delta("\n\n" + MENTOR_MARKER + "\n\n");

        // ── ステージ2: 辛口フラット判定人 ────────────
        const mentor = await callStage({
          apiKey, modelId,
          system: MENTOR_SYSTEM_PROMPT,
          user: buildMentorPrompt(input, plan.full),
          onDelta: delta,
        });
        if (mentor.error) {
          sse({ type: "error", message: "判定人の点検中にエラー: " + mentor.error });
        }
        sse({ type: "message_stop" });
      } catch (err) {
        sse({ type: "error", message: "予期しないエラー: " + err.message });
      }
      closed = true;
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
