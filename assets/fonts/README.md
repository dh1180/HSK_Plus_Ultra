# 앱에 포함된 글꼴

모든 글꼴을 앱과 함께 배포합니다. 앱을 실행할 때 외부 서버에서 글꼴을 내려받지 않습니다. 두 원본의 [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/) 고지는 이 폴더에 있으며 앱에 표시할 수 있도록 `licenses.json`에도 담았습니다.

## 한국어와 병음

[Kil Hyung-jin의 Pretendard v1.3.9](https://github.com/orioncactus/pretendard/tree/v1.3.9/packages/pretendard/dist/public/static)에서 아래 세 OTF를 변경 없이 사용합니다. [원본 고지](https://github.com/orioncactus/pretendard/blob/v1.3.9/LICENSE)는 [Pretendard-OFL.txt](Pretendard-OFL.txt)에 보관했습니다.

| 파일 | 굵기 | 원본 SHA-256 |
| --- | --- | --- |
| Pretendard-Regular.otf | 400 | `3ffbacde6ab8411f1d2db54bb9b1f0b3ee2a738932033722cf0388c06aed1c93` |
| Pretendard-SemiBold.otf | 600 | `c89bc43027dc7cde5726e96223376f8eec09302b2fc1f8147fd5b57cfc376118` |
| Pretendard-ExtraBold.otf | 800 | `c35fe941b7568d52a96010561540e47f9d3948dfde66ba25bc1908233e0a40cd` |

## 중국어 간체

HanStudy는 [Google Fonts의 Noto Sans SC](https://github.com/google/fonts/tree/a85815a42757630ce188fdad368c2dfc444d4773/ofl/notosanssc)를 이 앱의 학습 자료에 맞게 가공한 파생 글꼴입니다. 원본의 저작권자는 Adobe입니다. [원본 고지](https://github.com/google/fonts/blob/a85815a42757630ce188fdad368c2dfc444d4773/ofl/notosanssc/OFL.txt)는 [NotoSansSC-OFL.txt](NotoSansSC-OFL.txt)에 보관했습니다. 두 파생 글꼴에도 SIL OFL 1.1을 적용합니다.

- 원본은 [NotoSansSC[wght].ttf](https://raw.githubusercontent.com/google/fonts/a85815a42757630ce188fdad368c2dfc444d4773/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf)입니다. SHA-256은 `a3041811a78c361b1de50f953c805e0244951c21c5bd412f7232ef0d899af0da`입니다.
- 앱에 표시하는 단어, 예문과 기호를 추출하고 가변 글꼴을 두 개의 고정 굵기로 변환했습니다. 내부 제품명과 글꼴 이름도 변경했습니다. `HanStudy-Medium.ttf`는 굵기 500, `HanStudy-Bold.ttf`는 굵기 700입니다.
- 사용자가 입력한 임의의 글자 등 포함되지 않은 글리프에는 운영체제의 대체 글꼴이 필요합니다.

## 학습 자료가 바뀔 때

일반 빌드에서는 저장된 파일을 그대로 사용합니다. 한자가 추가되면 설치된 프로젝트 의존성, Python 3.11 이상과 fontTools 4.69.1을 사용하여 저장소 루트에서 아래 명령을 실행할 수 있습니다. 원본 TTF 경로를 인수로 전달합니다.

```sh
python scripts/build-study-fonts.py path/to/NotoSansSC-variable.ttf
```

스크립트는 원본 해시와 실제 어휘 데이터의 문자 지원 여부를 검사한 뒤 두 파생 글꼴 및 앱용 고지 파일을 생성합니다.
