'use strict';

// Pronounce kana, leaving punctuation, roman letters and unknown text untouched.
function kanaToHangul(text) {
  const kana = String(text ?? '')
    .replace(/[\uFF61-\uFF9F]+/gu, run => run.normalize('NFKC'))
    .normalize('NFC')
    .replace(/[ァ-ヶヽヾ]/gu, c => String.fromCharCode(c.charCodeAt(0) - 96))
    .replace(/(こんにち|こんばん)は(?=$|[\s、。,.!！?？「」『』〜～…♪])/gu, '$1わ');
  const single = {
    あ:'아', い:'이', う:'우', え:'에', お:'오',
    か:'카', き:'키', く:'쿠', け:'케', こ:'코',
    が:'가', ぎ:'기', ぐ:'구', げ:'게', ご:'고',
    さ:'사', し:'시', す:'스', せ:'세', そ:'소',
    ざ:'자', じ:'지', ず:'즈', ぜ:'제', ぞ:'조',
    た:'타', ち:'치', つ:'츠', て:'테', と:'토',
    だ:'다', ぢ:'지', づ:'즈', で:'데', ど:'도',
    な:'나', に:'니', ぬ:'누', ね:'네', の:'노',
    は:'하', ひ:'히', ふ:'후', へ:'헤', ほ:'호',
    ば:'바', び:'비', ぶ:'부', べ:'베', ぼ:'보',
    ぱ:'파', ぴ:'피', ぷ:'푸', ぺ:'페', ぽ:'포',
    ま:'마', み:'미', む:'무', め:'메', も:'모',
    や:'야', ゆ:'유', よ:'요', ら:'라', り:'리', る:'루', れ:'레', ろ:'로',
    わ:'와', ゐ:'이', ゑ:'에', を:'오', ゔ:'부',
    ぁ:'아', ぃ:'이', ぅ:'우', ぇ:'에', ぉ:'오', ゃ:'야', ゅ:'유', ょ:'요',
    ゎ:'와', ゕ:'카', ゖ:'케'
  };
  const pair = {
    きゃ:'캬',きゅ:'큐',きょ:'쿄',きぇ:'켸',
    ぎゃ:'갸',ぎゅ:'규',ぎょ:'교',ぎぇ:'계',
    しゃ:'샤',しゅ:'슈',しょ:'쇼',しぇ:'셰',
    じゃ:'자',じゅ:'주',じょ:'조',じぇ:'제',
    ぢゃ:'자',ぢゅ:'주',ぢょ:'조',ぢぇ:'제',
    ちゃ:'차',ちゅ:'추',ちょ:'초',ちぇ:'체',
    にゃ:'냐',にゅ:'뉴',にょ:'뇨',にぇ:'녜',
    ひゃ:'햐',ひゅ:'휴',ひょ:'효',ひぇ:'혜',
    びゃ:'뱌',びゅ:'뷰',びょ:'뵤',びぇ:'볘',
    ぴゃ:'퍄',ぴゅ:'퓨',ぴょ:'표',ぴぇ:'폐',
    みゃ:'먀',みゅ:'뮤',みょ:'묘',みぇ:'몌',
    りゃ:'랴',りゅ:'류',りょ:'료',りぇ:'례',
    いぇ:'예',うぃ:'위',うぇ:'웨',うぉ:'워',
    くぁ:'콰',くぃ:'퀴',くぇ:'퀘',くぉ:'쿼',くゎ:'콰',
    ぐぁ:'과',ぐぃ:'귀',ぐぇ:'궤',ぐぉ:'궈',ぐゎ:'과',
    すぃ:'시',ずぃ:'지',つぁ:'차',つぃ:'치',つぇ:'체',つぉ:'초',
    てぃ:'티',でぃ:'디',てゅ:'튜',でゅ:'듀',とぅ:'투',どぅ:'두',
    ふぁ:'파',ふぃ:'피',ふぇ:'페',ふぉ:'포',ふゅ:'퓨',
    ゔぁ:'바',ゔぃ:'비',ゔぇ:'베',ゔぉ:'보',ゔゅ:'뷰'
  };
  const output = [];
  let last = '', vowel = '';
  for (let i = 0; i < kana.length; i++) {
    const c = kana[i];
    if (c === 'ん' || c === 'っ') {
      // Hangul jongseong indices. A nasal takes the place of the next onset.
      const next = kana[i + 1] || '';
      const final = c === 'っ' ? 19 : /[まみむめもばびぶべぼぱぴぷぺぽ]/u.test(next)
        ? 16 : /[かきくけこがぎぐげご]/u.test(next) ? 21 : 4;
      if (last && (last.charCodeAt(0) - 0xac00) % 28 === 0) {
        output[output.length - 1] = String.fromCharCode(last.charCodeAt(0) + final);
      } else {
        output.push(c === 'ん' ? '응' : '읏');
      }
      last = vowel = '';
      continue;
    }
    const combo = pair[kana.slice(i, i + 2)];
    if (combo) i++;
    last = combo || single[c] || (c === 'ー' && vowel) || '';
    output.push(last || c);
    if (last) {
      const medial = Math.floor((last.charCodeAt(0) - 0xac00) / 28) % 21;
      vowel = '아애아애어에어에오아애에오우어에이우우이이'[medial];
    } else {
      vowel = '';
    }
  }
  return output.join('');
}

// Kuromoji's pronunciation includes long vowels and spoken particles.
function spokenHangul(tokens) {
  if (!Array.isArray(tokens)) return '';
  let line = '', previous = null;
  for (const token of tokens) {
    if (!token) continue;
    const surface = String(token.surface_form ?? '');
    if (!surface) continue;
    const reading = [token.pronunciation, token.reading]
      .find(value => typeof value === 'string' && value.trim() && value !== '*');
    const particle = token.pos === '助詞';
    const special = particle && ({'は':'ワ','へ':'エ','を':'オ'})[surface];
    const word = /[ぁ-ゟァ-ヿ一-鿿々]/u.test(surface) && (special || reading)
      ? kanaToHangul(special || reading) : surface;
    const attached = particle || token.pos === '助動詞' ||
      ['接尾','非自立'].includes(token.pos_detail_1) || previous?.pos === '接頭詞' ||
      (previous?.pos === '助詞' && previous.pos_detail_1 === '接続助詞' &&
        /^(いる|い|る|しまう|しまっ|くれ|ください|みる|おく|いた)$/u.test(surface));
    const space = line && !attached && !/[\s「『（(【〈《“‘・／/\-]$/u.test(line) &&
      !/^[\s、。，．,.!?！？:：;；」』）)】〉》”’…〜～♪・／/\-ー]/u.test(word);
    if (space) line += ' ';
    line += word;
    previous = token;
  }
  return line;
}
