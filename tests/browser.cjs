const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const licenses = require('../assets/fonts/licenses.json');

// Runs against a production export, without exposing a preview on the network.
const root = path.resolve('dist');
const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  try {
    const data = await fs.readFile(file);
    res.setHeader('Content-Type', file.endsWith('.js') ? 'application/javascript' : file.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream');
    res.end(data);
  } catch { res.writeHead(404).end(); }
});
const wait = (fn) => new Promise((resolve,reject) => {
  const started = Date.now();
  const tick = async () => { try { if(await fn()) return resolve(); if(Date.now()-started > 10_000) throw new Error('Condition timed out'); setTimeout(tick,50); } catch(e) { reject(e); } }; tick();
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({headless:true, ...(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE, args:['--no-sandbox','--disable-dev-shm-usage']} : {})});
  const context = await browser.newContext({viewport:{width:390,height:844}});
  const page = await context.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const button = (name) => page.getByRole('button', {name, exact:true});
  const nav = (name) => page.getByRole('tab', {name, exact:true});
  const selectedTab = (name) => page.getByRole('tab', {name, exact:true, selected:true}).waitFor();
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('hsk-plus-ultra:state:v2')));
  const checkVisible = async (text) => { await page.getByText(text,{exact:true}).filter({visible:true}).waitFor({state:'visible'}); };
  const endSession = async () => {
    await button('남은 세션 종료 · 답변 기록은 유지').click();
    await button('세션 종료 확인').click();
  };
  try {
    await page.goto(url);
    // A real v1 user retains history through the v2 migration.
    await page.evaluate(() => localStorage.setItem('hsk-plus-ultra:progress:v1',JSON.stringify({'hsk1-0001':{stage:'LONG_TERM',nextReviewAt:null,lastReviewedAt:'2026-09-19T12:00:00.000Z',seenCount:1,knownCount:1,relearnCount:0}})));
    await page.reload();
    await checkVisible('단어판다');
    await button('HSK 2 바로가기').click();
    const heading = page.getByText('HSK 2 단어', {exact:true});
    const top = (await heading.boundingBox()).y;
    await page.evaluate(() => {
      window.showedSaveBanner = false;
      const observer = new MutationObserver(records => {
        if (records.some(record => [...record.addedNodes].some(node => node.textContent === '저장 중…'))) {
          window.showedSaveBanner = true;
        }
      });
      observer.observe(document.body, {subtree:true, childList:true});
      window.stopSaveObserver = () => observer.disconnect();
    });
    await button('단어 검색으로 이동').click();
    await wait(() => page.getByRole('textbox', {name:'단어 검색'}).evaluate(input => document.activeElement === input));
    await page.getByRole('tab', {name:'학습 0',exact:true}).click();
    await checkVisible('아직 이 목록에 단어가 없습니다.');
    await button('전체 단어 보기').click();
    await button('급수 선택으로 돌아가기').click();
    await button('HSK 2 바로가기').click();
    await button('10개').click();
    await wait(() => page.evaluate(() => JSON.parse(localStorage.getItem('hsk-plus-ultra:state:v2') || '{}').dailyTarget === 10));
    assert.equal((await heading.boundingBox()).y, top);
    assert.equal(await page.evaluate(() => { window.stopSaveObserver(); return window.showedSaveBanner; }), false);
    await page.getByRole('textbox', {name:'단어 검색'}).fill('zuobian');
    await button('左边, zuǒbian, 왼쪽, 학습하기').click();
    assert.equal(await page.getByRole('button', {name:/알고 있음/}).isDisabled(), true);
    const wordButton = button('左边, 뜻 보기');
    assert.equal(await wordButton.locator('svg').count(), 0, 'Show only the word without a handwriting grid');
    const prompt = page.getByText('左边', {exact:true}).filter({visible:true}).first();
    const promptTop = (await prompt.boundingBox()).y;
    await wordButton.click();
    assert.ok(Math.abs((await prompt.boundingBox()).y - promptTop) < 1);
    await checkVisible('서점은 왼쪽에 있다.');
    const firstKnown = await page.getByRole('button', {name:/알고 있음/}).boundingBox();
    await page.getByRole('button', {name:/다시 학습 다음/}).click();
    await wait(async () => Boolean(await page.evaluate(() => JSON.parse(localStorage.getItem('hsk-plus-ultra:state:v2') || '{}').session?.retryIds.includes('hsk2-0500'))));
    await button('左边, 뜻 보기').waitFor();
    assert.deepEqual(await page.getByRole('button', {name:/알고 있음/}).boundingBox(), firstKnown, 'Retry must keep the answer buttons in place');
    await page.reload();
    await checkVisible('1개 남았어요');
    await checkVisible('0 / 1개 완료');
    await checkVisible('다시 학습 1개 포함');
    if(process.env.SCREENSHOT_DIR) {
      await fs.mkdir(process.env.SCREENSHOT_DIR,{recursive:true});
      await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'resume-390.png')});
    }
    await button('남은 세션 종료 · 답변 기록은 유지').click();
    await button('취소').click();
    await button('중단한 학습 이어하기').click();
    await button('左边, 뜻 보기').waitFor();
    assert.equal(await page.getByRole('button', {name:/알고 있음/}).isDisabled(), true);
    await button('左边, 뜻 보기').click();
    await page.getByRole('button', {name:/알고 있음/}).click();
    await checkVisible('이번 학습 완료');
    const summary = await page.locator('body').innerText();
    assert.match(summary, /학습한 단어\s*1/);
    assert.match(summary, /다시 학습 응답\s*1/);
    // The previous answer already created this key. Wait for completion
    // to reach storage before checking the final answer and due date.
    await wait(async () => (await state())?.session === null);
    let stored = (await state()).progress;
    assert.equal(stored['hsk1-0001'].stage,'LONG_TERM');
    assert.equal(stored['hsk2-0500'].stage, 'DAY_3');
    assert.equal(stored['hsk2-0500'].seenCount, 2);
    const dateLabel = await page.evaluate(iso => {
      const dueDate = new Date(iso);
      return `${dueDate.getMonth()+1}월 ${dueDate.getDate()}일`;
    }, stored['hsk2-0500'].nextReviewAt);
    await checkVisible(dateLabel);
    await button('돌아가기').click();
    await button('HSK 2 바로가기').waitFor();
    await page.reload();
    await button('HSK 2 바로가기').click();
    await page.getByRole('tab',{name:'학습 1',exact:true}).click();
    await checkVisible('左边');
    await page.getByRole('tab',{name:'전체 200',exact:true}).click();
    await button('더 보기 (50 / 200)').click();
    await button('더 보기 (100 / 200)').waitFor();
    const search = page.getByRole('textbox',{name:'단어 검색'});
    await search.evaluate(node => node.scrollIntoView({block:'start'}));
    const searchTop = (await search.boundingBox()).y;
    await search.fill('no-results-123');
    await checkVisible('검색 결과가 없습니다.');
    assert.ok(Math.abs((await search.boundingBox()).y - searchTop) < 1);
    await button('급수 선택으로 돌아가기').click();
    await button('HSK 6 바로가기').click();
    await page.getByRole('textbox',{name:'단어 검색'}).fill('大都');
    await page.getByRole('button',{name:/^大都,.*학습하기/}).click();
    await button('大都, 뜻 보기').click();
    await checkVisible('dàdōu');
    await checkVisible('이곳의 상점은 대부분 저녁 여덟 시에 문을 닫는다.');
    await button('검수 정보와 출처').click();
    await checkVisible('공식 HSK 시험 대강 · PDF 176쪽 · 원문 병음 dàdū · 원문 보기');
    assert.equal(await page.getByRole('button',{name:/알고 있음/}).isEnabled(), true);
    await button('학습 닫기').click();
    await endSession();
    await button('급수 선택으로 돌아가기').click();

    // An editorial POS supplement remains visible alongside the original-source disclosure.
    await button('HSK 5 바로가기').click();
    await page.getByRole('textbox',{name:'단어 검색'}).fill('客服');
    await page.getByRole('button',{name:/^客服,.*학습하기/}).click();
    await button('客服, 뜻 보기').click();
    await checkVisible('명사(원문: 형용사)');
    await checkVisible('이 가게의 고객센터에 연락해 주세요.');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await button('학습 닫기').click();
    await endSession();
    await button('급수 선택으로 돌아가기').click();

    // Baseline responsive views and horizontal overflow at narrow/tablet widths.
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:width===320?568:900});
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
      if(process.env.SCREENSHOT_DIR && width === 390) {
        await fs.mkdir(process.env.SCREENSHOT_DIR,{recursive:true});
        await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'home-390.png'),fullPage:true});
      }
      await button('HSK 2 바로가기').click();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
      await page.getByRole('textbox',{name:'단어 검색'}).fill('爱好');
      await page.getByRole('button',{name:/^爱好,.*학습하기/}).click();
      await button('爱好, 뜻 보기').click();
      await checkVisible('내 취미는 수영이다.');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
      if(process.env.SCREENSHOT_DIR) {
        await fs.mkdir(process.env.SCREENSHOT_DIR,{recursive:true});
        await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,`study-${width}.png`)});
      }
      await button('학습 닫기').click(); await endSession(); await button('급수 선택으로 돌아가기').click();
    }
    // The recorded jump was the outer card growing on reveal and shrinking on the next word.
    for (const [width, height] of [[320, 568], [390, 844], [500, 294], [520, 320], [559, 350], [560, 350], [844, 390], [1726, 1080]]) {
      await page.setViewportSize({width, height});
      await button('HSK 1 바로가기').click();
      await page.getByRole('button',{name:/^\d+개 학습하기$/}).click();
      const frame = page.getByTestId('study-card-frame');
      const known = page.getByRole('button', {name:/알고 있음/});
      const close = button('학습 닫기');
      const geometry = () => Promise.all([frame.boundingBox(), known.boundingBox(), close.boundingBox()]);
      const covered = await geometry();
      assert.ok(covered.every(Boolean));
      await page.getByRole('button', {name:/뜻 보기$/}).click();
      await checkVisible('정답 확인');
      const detail = page.getByTestId('study-detail');
      assert.ok((await detail.boundingBox()).height >= 100, 'The answer must have usable space');
      await page.getByRole('button', {name:'중국어 예문 듣기'}).scrollIntoViewIfNeeded();
      if (process.env.SCREENSHOT_DIR) await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,`reveal-${width}.png`)});
      assert.deepEqual(await geometry(), covered, 'Reveal keeps the whole card, header and buttons in place');
      await known.click();
      await page.getByRole('button', {name:/뜻 보기$/}).waitFor();
      assert.equal(await known.isDisabled(), true);
      assert.deepEqual(await geometry(), covered, 'Next word keeps the study shell in place');
      await close.click();
      await endSession();
      await button('급수 선택으로 돌아가기').click();
    }

    // The home shortcut starts a due-only session in the correct level.
    await page.evaluate(() => {
      const key = 'hsk-plus-ultra:state:v2';
      const data = JSON.parse(localStorage.getItem(key));
      data.progress['hsk2-0500'].nextReviewAt = '2026-01-01T00:00:00.000Z';
      localStorage.setItem(key, JSON.stringify(data));
    });
    await page.reload();
    await button('HSK 2 복습만 1개 시작').click();
    await button('左边, 뜻 보기').waitFor();
    await wait(async () => (await state()).session?.level === 2);
    const due = await state();
    assert.deepEqual(due.session.originalIds, ['hsk2-0500']);
    await button('학습 닫기').click();
    await selectedTab('홈');
    await button('중단한 학습 이어하기').click();
    await button('左边, 뜻 보기').waitFor();
    assert.deepEqual(await state(), due, 'Closing and resuming a home review must not record an answer');
    await page.keyboard.press('2');
    await button('左边, 뜻 보기').waitFor();
    await page.keyboard.press('Space');
    await checkVisible('왼쪽');
    await page.keyboard.press('2');
    await checkVisible('이번 학습 완료');
    await button('돌아가기').click();
    await button('HSK 2 바로가기').waitFor();
    await selectedTab('홈');

    // A storage read failure must not become an empty writable progress map.
    await page.evaluate(() => localStorage.setItem('hsk-plus-ultra:state:v2', 'null'));
    await page.reload(); await checkVisible('학습 기록을 불러오지 못했습니다. 기존 기록은 보존됩니다.');
    assert.equal(await page.evaluate(() => localStorage.getItem('hsk-plus-ultra:state:v2')), 'null');
    await page.evaluate(() => localStorage.clear());
    await button('다시 불러오기').click();

    // A fresh home shortcut starts the default batch directly and returns home.
    await button('HSK 1 시작하기').click();
    await page.getByRole('button', {name:/뜻 보기$/}).waitFor();
    await wait(async () => (await state())?.session?.level === 1);
    const quick = await state();
    assert.equal(quick.session.originalIds.length, quick.dailyTarget);
    const firstPrompt = page.getByRole('button', {name:/뜻 보기$/});
    const promptLabel = await firstPrompt.getAttribute('aria-label');
    await firstPrompt.click();
    await checkVisible('정답 확인');
    await button('학습 닫기').click();
    await selectedTab('홈');
    await button('HSK 2 바로가기').waitFor();
    await button('중단한 학습 이어하기').click();
    await page.getByRole('button', {name:/뜻 보기$/}).waitFor();
    assert.equal(await firstPrompt.getAttribute('aria-label'), promptLabel);
    assert.equal(await page.getByRole('button', {name:/알고 있음/}).isDisabled(), true);
    assert.deepEqual((await state()).progress, quick.progress);
    assert.deepEqual((await state()).session, quick.session);
    await button('학습 닫기').click();
    await button('HSK 2 바로가기').waitFor();
    await endSession();
    await wait(async () => (await state()).session === null);
    await button('HSK 2 바로가기').click();

    // A write failure must be visible and recoverable without losing the in-memory answer.
    await page.evaluate(() => {
      window.originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function(){ throw new Error('Simulated storage failure'); };
    });
    await page.getByRole('textbox',{name:'단어 검색'}).fill('爱好');
    await page.getByRole('button',{name:/^爱好,.*학습하기/}).click(); await button('爱好, 뜻 보기').click();
    await button('다시 저장').waitFor();
    await button('학습 닫기').click();
    await button('중단한 학습 이어하기').click();
    await button('爱好, 뜻 보기').click();
    const retryFrame = page.getByTestId('study-card-frame');
    const beforeRetry = await retryFrame.boundingBox();
    await page.evaluate(() => { Storage.prototype.setItem = window.originalSetItem; });
    await button('다시 저장').click();
    await button('다시 저장').waitFor({state:'hidden'});
    assert.deepEqual(await retryFrame.boundingBox(), beforeRetry);
    await page.evaluate(() => { Storage.prototype.setItem = function(){ throw new Error('Simulated storage failure'); }; });
    await page.getByRole('button',{name:/알고 있음/}).click();
    await checkVisible('모두 장기 기억 단계라 예정된 복습이 없어요.');
    await button('다시 저장').waitFor();
    const summaryHeading = page.getByText('이번 학습 완료', {exact:true});
    const summaryTop = (await summaryHeading.boundingBox()).y;
    await page.evaluate(() => { Storage.prototype.setItem = window.originalSetItem; });
    await button('다시 저장').click();
    await button('다시 저장').waitFor({state:'hidden'});
    assert.ok(Math.abs((await summaryHeading.boundingBox()).y - summaryTop) < 1);
    stored = await page.evaluate(() => JSON.parse(localStorage.getItem('hsk-plus-ultra:state:v2')).progress);
    assert.equal(stored['hsk2-0302'].stage, 'LONG_TERM');
    await button('돌아가기').click();
    assert.equal(await page.getByRole('textbox',{name:'단어 검색'}).inputValue(), '爱好');
    await button('급수 선택으로 돌아가기').click();
    await button('설정 · 기록 백업').click();
    const privacy = button('개인정보처리방침');
    await privacy.click();
    await checkVisible('기기에 저장하는 정보');
    await button('개인정보처리방침 전문 보기').waitFor({state:'visible'});
    await privacy.click();
    await page.getByText('기기에 저장하는 정보',{exact:true}).waitFor({state:'hidden'});
    await button('MD테크 고객지원').click();
    await button('mdtech26@naver.com').waitFor({state:'visible'});
    await button('MD테크 고객지원').click();
    const backupButton = button('기록 백업 내보내기');
    const backupTop = (await backupButton.boundingBox()).y;
    const downloadPromise = page.waitForEvent('download');
    await backupButton.click();
    const download = await downloadPromise;
    await checkVisible('백업 저장 화면을 열었습니다. 선택한 위치에 저장되었는지 확인해 주세요.');
    assert.ok(Math.abs((await backupButton.boundingBox()).y - backupTop) < 1);
    const backup = await fs.readFile(await download.path(),'utf8');
    assert.equal(download.suggestedFilename(), '단어판다-학습기록.json');
    assert.equal(JSON.parse(backup).app, '단어판다');
    assert.equal(JSON.parse(backup).data.progress['hsk2-0302'].stage,'LONG_TERM');
    await button('학습 기록 초기화').click();
    await button('취소').click();
    await button('학습 기록 초기화').click();
    await button('모두 초기화').click();
    await checkVisible('학습한 단어 0개 · 한 번에 20개');
    const picker = page.waitForEvent('filechooser');
    await button('백업 파일 불러오기').click();
    await (await picker).setFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(backup)});
    await button('기록 교체').click();
    await page.getByText('백업으로 교체할까요?',{exact:true}).waitFor({state:'hidden'});
    await checkVisible('학습한 단어 1개 · 한 번에 20개');
    const beforeInvalid = await page.evaluate(() => localStorage.getItem('hsk-plus-ultra:state:v2'));
    const invalidPicker = page.waitForEvent('filechooser');
    await button('백업 파일 불러오기').click();
    await (await invalidPicker).setFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
    await checkVisible('단어판다 백업 파일이 아닙니다.');
    assert.equal(await page.evaluate(() => localStorage.getItem('hsk-plus-ultra:state:v2')),beforeInvalid);
    await page.setViewportSize({width:320,height:568});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),true);
    if(process.env.SCREENSHOT_DIR) await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'settings-320.png'),fullPage:true});
    // Each bundled font has a distinct, complete offline license. Closing preserves the backup notice.
    await button('글꼴 라이선스').click();
    const closeLicense = button('글꼴 라이선스 닫기');
    await closeLicense.waitFor();
    await nav('Pretendard').waitFor();
    await checkVisible(licenses.pretendard);
    await nav('HanStudy').click();
    await checkVisible(licenses.hanStudy);
    assert.equal(await page.getByText(licenses.pretendard,{exact:true}).count(),0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),true);
    if(process.env.SCREENSHOT_DIR) await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'license-320.png'),animations:'disabled'});
    await nav('Pretendard').click();
    await checkVisible(licenses.pretendard);
    await closeLicense.click();
    await closeLicense.waitFor({state:'hidden'});
    await checkVisible('단어판다 백업 파일이 아닙니다.');
    assert.equal(await page.evaluate(() => localStorage.getItem('hsk-plus-ultra:state:v2')),beforeInvalid);
    await page.reload();
    stored = await page.evaluate(() => JSON.parse(localStorage.getItem('hsk-plus-ultra:state:v2')).progress);
    assert.equal(stored['hsk2-0302'].stage,'LONG_TERM');
    assert.equal(await page.locator('html').getAttribute('lang'), 'ko');

    // A paused level is not replaced by studying a second one. Both survive a reload.
    const row = (prefix, action) => page.getByRole('button', {name: new RegExp('^' + prefix + ',.*' + action + '$')}).first();
    const openWord = async (level, word) => {
      await button('HSK ' + level + ' 바로가기').click();
      await page.getByRole('textbox', {name:'단어 검색'}).fill(word);
      await row(word, '학습하기').click();
      await button(word + ', 뜻 보기').waitFor();
    };
    await openWord(2, '左边');
    await button('학습 닫기').click();
    assert.equal(await page.getByRole('textbox',{name:'단어 검색'}).inputValue(), '左边');
    await button('급수 선택으로 돌아가기').click();
    await openWord(4, '重');
    await page.getByRole('button',{name:'중국어 문맥 듣기'}).waitFor();
    await wait(async () => (await state()).pausedSessions?.[2]?.remainingIds[0] === 'hsk2-0500');
    await page.reload();
    await button('중단한 학습 이어하기').click();
    await button('重, 뜻 보기').click();
    const ratings = page.getByRole('button', {name:/ 다음 /});
    assert.equal(await ratings.count(), 2);
    assert.equal(await ratings.first().getAttribute('aria-label'), '다시 학습 다음 한 번 더');
    assert.equal(await ratings.last().getAttribute('aria-label'), '알고 있음 다음 장기 기억');
    const beforeThirdKey = await state();
    await page.keyboard.press('3');
    await page.getByRole('button', {name:'알고 있음 다음 장기 기억'}).waitFor();
    assert.deepEqual(await state(), beforeThirdKey);
    const id = beforeThirdKey.session.remainingIds[0];
    await page.keyboard.press('1');
    await button('重, 뜻 보기').waitFor();
    await wait(async () => (await state()).session?.retryIds.includes(id));
    const firstMiss = (await state()).progress[id];
    assert.equal(firstMiss.stage, 'DAY_3');
    assert.equal(Date.parse(firstMiss.nextReviewAt) - Date.parse(firstMiss.lastReviewedAt), 3 * 86400000);
    await button('重, 뜻 보기').click();
    assert.equal(await ratings.count(), 2);
    await page.keyboard.press('2');
    await checkVisible('이번 학습 완료');
    await wait(async () => (await state()).session?.level === 2);
    assert.equal((await state()).progress[id].nextReviewAt, firstMiss.nextReviewAt);
    await button('돌아가기').click();
    await button('HSK 2 바로가기').waitFor();
    await button('중단한 학습 이어하기').click();
    await button('左边, 뜻 보기').waitFor();
    await button('학습 닫기').click();
    await button('HSK 2 바로가기').waitFor();
    await endSession();
    await nav('학습 현황').click();
    await checkVisible('급수별 현황');
    await nav('단어 검색').click();
    const globalSearch = page.getByRole('textbox',{name:'단어 검색'});
    await globalSearch.evaluate(input => input.scrollIntoView({block:'start'}));
    const fieldTop = (await globalSearch.boundingBox()).y;
    await globalSearch.fill('invalid-0000');
    await checkVisible('검색 결과가 없습니다.');
    assert.ok(Math.abs((await globalSearch.boundingBox()).y - fieldTop) < 1);
    await button('검색어 지우기').click();
    assert.equal(await globalSearch.inputValue(), '');
    await globalSearch.fill('lvyou');
    await row('旅游','미리 보기').click();
    await button('旅游, 뜻 보기').click();
    assert.equal(await page.getByRole('button',{name:/알고 있음 다음/}).count(),0);
    await button('목록으로 돌아가기').click();
    assert.equal(await globalSearch.inputValue(),'lvyou');

    // A level filter narrows the current query and survives a read-only preview.
    const scope = name => page.getByRole('radio',{name,exact:true});
    const filters = page.getByRole('radiogroup',{name:'검색 급수'});
    assert.equal(await filters.getByRole('radio').count(), 7);
    assert.equal(await scope('전체 급수').isChecked(), true);
    await scope('HSK 1급').click();
    await checkVisible('검색 결과가 없습니다.');
    assert.equal(await row('旅游','미리 보기').count(), 0);
    await button('전체 급수에서 검색').click();
    assert.equal(await scope('전체 급수').isChecked(), true);
    assert.equal(await globalSearch.inputValue(),'lvyou');
    await scope('HSK 2급').click();
    assert.equal(await scope('HSK 2급').isChecked(), true);
    const beforePreview = await state();
    await row('旅游','미리 보기').click();
    await button('旅游, 뜻 보기').click();
    await button('목록으로 돌아가기').click();
    await selectedTab('단어 검색');
    assert.equal(await globalSearch.inputValue(),'lvyou');
    assert.equal(await scope('HSK 2급').isChecked(), true);
    assert.equal(await filters.getByRole('radio',{checked:true}).count(), 1);
    await row('旅游','미리 보기').waitFor();
    assert.deepEqual(await state(), beforePreview);
    if(process.env.SCREENSHOT_DIR) await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'filtered-search-320.png')});
    await nav('홈').click();

    // A stale tab may update the batch size, but cannot erase a newer answer.
    const other = await context.newPage();
    await other.goto(url);
    await other.getByRole('button',{name:'HSK 1 바로가기'}).click();
    await openWord(2,'左边');
    await button('左边, 뜻 보기').click();
    await page.getByRole('button',{name:/알고 있음 다음/}).click();
    await wait(async () => (await state()).progress['hsk2-0500']?.stage === 'LONG_TERM');
    await other.getByRole('button',{name:'10개',exact:true}).click();
    await wait(async () => (await state()).dailyTarget === 10);
    await other.close();
    await page.reload();
    await button('HSK 2 바로가기').waitFor();
    assert.equal((await state()).progress['hsk2-0500'].stage, 'LONG_TERM');
    assert.deepEqual(errors, []);
    console.log('Browser checks passed: v1 migration, paused session reload, home shortcuts and resume, backup download/restore, reset confirmation, invalid import preserves original, bundled font licenses, whole-list search, filtered preview return, single-word retry concealment, unique summary, persistence/reload, pagination, empty search, HSK 6 pronunciation, 4 viewport widths, due-only review, keyboard controls, corrupt storage, write failure/recovery, no uncaught page errors.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
