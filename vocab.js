const TOEIC_BASE_WORDS = [
  ["abide", "지키다; 준수하다"], ["ability", "능력"], ["absence", "부재; 결석"], ["absolute", "완전한; 절대적인"],
  ["absorb", "흡수하다"], ["accelerate", "가속하다"], ["accept", "받아들이다"], ["access", "접근; 이용"],
  ["accommodate", "수용하다; 편의를 제공하다"], ["accompany", "동행하다"], ["accomplish", "완수하다"], ["account", "계좌; 설명"],
  ["accurate", "정확한"], ["achieve", "달성하다"], ["acquire", "얻다; 습득하다"], ["adapt", "적응하다; 조정하다"],
  ["additional", "추가의"], ["address", "주소; 다루다"], ["adequate", "충분한"], ["adjust", "조정하다"],
  ["administration", "관리; 행정"], ["advantage", "이점"], ["advertise", "광고하다"], ["advise", "조언하다"],
  ["affect", "영향을 미치다"], ["afford", "감당하다"], ["agency", "대행사; 기관"], ["agenda", "의제"],
  ["agreement", "계약; 합의"], ["aim", "목표; 목표로 하다"], ["allow", "허락하다"], ["alternative", "대안"],
  ["amend", "수정하다"], ["announce", "발표하다"], ["annual", "연례의"], ["anticipate", "예상하다"],
  ["apologize", "사과하다"], ["appeal", "호소; 매력"], ["applicant", "지원자"], ["application", "신청서; 적용"],
  ["appointment", "약속; 임명"], ["appreciate", "감사하다; 진가를 알다"], ["approach", "접근하다; 방식"], ["approval", "승인"],
  ["arrange", "준비하다; 정리하다"], ["arrival", "도착"], ["article", "기사; 물품"], ["assemble", "조립하다; 모이다"],
  ["assess", "평가하다"], ["assign", "배정하다"], ["assist", "돕다"], ["associate", "관련시키다; 동료"],
  ["assume", "추정하다; 맡다"], ["attach", "첨부하다"], ["attend", "참석하다"], ["attract", "끌어들이다"],
  ["authorize", "허가하다"], ["available", "이용 가능한"], ["avoid", "피하다"], ["award", "상; 수여하다"],
  ["balance", "잔액; 균형"], ["banquet", "연회"], ["benefit", "혜택; 이익"], ["budget", "예산"],
  ["candidate", "후보자"], ["capacity", "수용력; 능력"], ["career", "경력"], ["catalog", "목록"],
  ["caution", "주의"], ["certificate", "증명서"], ["charge", "요금; 청구하다"], ["client", "고객"],
  ["commerce", "상업"], ["commission", "수수료; 위원회"], ["commit", "전념하다; 약속하다"], ["commodity", "상품"],
  ["compensate", "보상하다"], ["compile", "편집하다; 모으다"], ["complaint", "불만; 항의"], ["complete", "완료하다; 완전한"],
  ["comply", "따르다; 준수하다"], ["concern", "우려; 관련되다"], ["confirm", "확인하다"], ["consider", "고려하다"],
  ["consistent", "일관된"], ["construct", "건설하다"], ["consult", "상담하다"], ["consume", "소비하다"],
  ["contact", "연락하다; 연락처"], ["contain", "포함하다"], ["contract", "계약"], ["contribute", "기여하다"],
  ["convenient", "편리한"], ["coordinate", "조정하다"], ["corporate", "기업의"], ["cost", "비용"],
  ["deadline", "마감일"], ["deduct", "공제하다"], ["defect", "결함"], ["delay", "지연"],
  ["deliver", "배달하다"], ["demand", "수요; 요구하다"], ["department", "부서"], ["deposit", "보증금; 입금하다"],
  ["description", "설명"], ["designate", "지정하다"], ["destination", "목적지"], ["determine", "결정하다"],
  ["develop", "개발하다"], ["directory", "명부"], ["discount", "할인"], ["distribute", "배포하다"],
  ["document", "문서"], ["domestic", "국내의"], ["efficient", "효율적인"], ["eligible", "자격이 있는"],
  ["employee", "직원"], ["enclose", "동봉하다"], ["encourage", "격려하다"], ["equipment", "장비"],
  ["estimate", "견적; 추정하다"], ["evaluate", "평가하다"], ["exceed", "초과하다"], ["expense", "비용"],
  ["extend", "연장하다"], ["facility", "시설"], ["familiar", "익숙한"], ["feature", "특징"],
  ["fee", "수수료"], ["finance", "재정"], ["forecast", "예측"], ["frequent", "빈번한"],
  ["guarantee", "보장하다"], ["handle", "처리하다"], ["identify", "확인하다"], ["immediate", "즉각적인"],
  ["improve", "개선하다"], ["include", "포함하다"], ["increase", "증가하다"], ["indicate", "나타내다"],
  ["industry", "산업"], ["inform", "알리다"], ["inspect", "검사하다"], ["install", "설치하다"],
  ["insurance", "보험"], ["inventory", "재고"], ["invoice", "송장; 청구서"], ["itinerary", "여행 일정"],
  ["lease", "임대하다; 임대 계약"], ["maintain", "유지하다"], ["manufacture", "제조하다"], ["market", "시장"],
  ["negotiate", "협상하다"], ["notify", "알리다"], ["obtain", "얻다"], ["operate", "운영하다"],
  ["order", "주문하다"], ["participate", "참여하다"], ["policy", "정책; 규정"], ["postpone", "연기하다"],
  ["process", "처리하다; 절차"], ["produce", "생산하다"], ["profit", "이익"], ["purchase", "구매하다"],
  ["receipt", "영수증"], ["recommend", "추천하다"], ["refund", "환불"], ["register", "등록하다"],
  ["reimburse", "상환하다"], ["renovate", "개조하다"], ["replace", "교체하다"], ["request", "요청하다"],
  ["require", "요구하다"], ["reservation", "예약"], ["resign", "사임하다"], ["respond", "응답하다"],
  ["revenue", "수익"], ["schedule", "일정"], ["shipment", "배송"], ["shortage", "부족"],
  ["submit", "제출하다"], ["supervise", "감독하다"], ["supplier", "공급업체"], ["survey", "설문 조사"],
  ["temporary", "임시의"], ["transaction", "거래"], ["transfer", "이동하다; 송금하다"], ["update", "갱신하다"],
  ["valid", "유효한"], ["vendor", "판매업체"], ["warranty", "보증"], ["withdraw", "인출하다; 철회하다"],
];

const TOEIC_MODIFIERS = [
  ["annual", "연례"], ["available", "이용 가능한"], ["corporate", "기업"], ["financial", "재무"], ["international", "국제"],
  ["local", "지역"], ["regional", "지역별"], ["official", "공식"], ["previous", "이전"], ["current", "현재"],
  ["future", "향후"], ["monthly", "월간"], ["weekly", "주간"], ["daily", "일일"], ["urgent", "긴급"],
  ["detailed", "상세한"], ["accurate", "정확한"], ["updated", "갱신된"], ["revised", "수정된"], ["completed", "완료된"],
  ["approved", "승인된"], ["pending", "보류 중인"], ["required", "필수"], ["optional", "선택"], ["additional", "추가"],
  ["regular", "정기"], ["temporary", "임시"], ["permanent", "영구"], ["direct", "직접"], ["online", "온라인"],
  ["domestic", "국내"], ["overseas", "해외"], ["efficient", "효율적인"], ["reasonable", "합리적인"], ["competitive", "경쟁력 있는"],
  ["confidential", "기밀"], ["electronic", "전자"], ["manual", "수동"], ["automated", "자동화된"], ["professional", "전문적인"],
  ["experienced", "경험 있는"], ["qualified", "자격 있는"], ["reliable", "신뢰할 수 있는"], ["convenient", "편리한"], ["successful", "성공적인"],
  ["limited", "제한된"], ["expanded", "확장된"], ["special", "특별"], ["standard", "표준"], ["prompt", "신속한"],
];

const TOEIC_NOUNS = [
  ["account", "계좌"], ["agenda", "의제"], ["application", "신청서"], ["appointment", "약속"], ["approval", "승인"],
  ["assignment", "업무 배정"], ["benefit", "혜택"], ["budget", "예산"], ["candidate", "지원자"], ["catalog", "목록"],
  ["certificate", "증명서"], ["client", "고객"], ["conference", "회의"], ["contract", "계약"], ["deadline", "마감일"],
  ["department", "부서"], ["discount", "할인"], ["document", "문서"], ["employee", "직원"], ["equipment", "장비"],
  ["estimate", "견적"], ["expense", "비용"], ["facility", "시설"], ["feedback", "의견"], ["invoice", "청구서"],
  ["itinerary", "일정표"], ["meeting", "회의"], ["notice", "공지"], ["order", "주문"], ["payment", "결제"],
  ["policy", "규정"], ["procedure", "절차"], ["product", "제품"], ["proposal", "제안서"], ["receipt", "영수증"],
  ["refund", "환불"], ["report", "보고서"], ["reservation", "예약"], ["schedule", "일정"], ["shipment", "배송"],
];

function buildToeicVocab() {
  const items = TOEIC_BASE_WORDS.map(([word, meaning], index) => ({
    id: `toeic-core-${index}`,
    word,
    meaning,
    accepted: meaning.split(";").map((part) => part.trim()),
  }));

  TOEIC_MODIFIERS.forEach(([modifier, modifierKo]) => {
    TOEIC_NOUNS.forEach(([noun, nounKo]) => {
      items.push({
        id: `toeic-${items.length}`,
        word: `${modifier} ${noun}`,
        meaning: `${modifierKo} ${nounKo}`,
        accepted: [`${modifierKo} ${nounKo}`, nounKo],
      });
    });
  });

  return items.slice(0, 2000).map((item, index) => ({ ...item, id: `toeic-${index}` }));
}

window.TOEIC_VOCAB = buildToeicVocab();
