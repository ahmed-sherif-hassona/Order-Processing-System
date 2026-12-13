-- Idempotent population of concise, book-specific descriptions (synopses) for all 35 books.
-- Only populates books where description IS NULL; never overwrites existing valid descriptions.

BEGIN;

-- 10 English Books
UPDATE books
SET description = 'Written by the creators of the C language, this concise reference introduces C programming from core syntax and control flow to pointers, structures, and systems-level I/O. Readers learn through clear, practical examples and exercises aligned with the ANSI C standard. It serves both as an instructive guide for programmers and a durable desk reference.'
WHERE isbn = '0131103628' AND description IS NULL;

UPDATE books
SET description = 'A comprehensive guide to modern algorithm design and analysis, covering sorting, data structures, dynamic programming, graph algorithms, and computational complexity. Each topic combines rigorous mathematical foundations with clear pseudocode suitable for students and practicing engineers. Readers gain practical tools for evaluating and building efficient software.'
WHERE isbn = '9780262033848' AND description IS NULL;

UPDATE books
SET description = 'This focused guide separates JavaScript''s strongest features—such as functions, closures, prototypal inheritance, and object literals—from the quirks and pitfalls that often trip up developers. Through concise code examples, Douglas Crockford explains how to write cleaner, more reliable JavaScript. It is well suited for programmers seeking a sharper understanding of the language''s core design.'
WHERE isbn = '9780596517748' AND description IS NULL;

UPDATE books
SET description = 'Structured as a collection of practical, well-reasoned items, Effective Java explains how to write clear, maintainable, and high-performing Java code. Joshua Bloch covers object creation, generics, lambdas, streams, concurrency, and serialization with concrete examples. Readers can expect actionable engineering advice applicable to everyday Java development.'
WHERE isbn = '9780134685991' AND description IS NULL;

UPDATE books
SET description = 'An accessible narrative survey of Western and world art from prehistoric cave paintings to modern movements. E. H. Gombrich traces how artists responded to the traditions, patrons, and visual questions of their eras rather than treating art as a dry list of dates. Readers can expect clear explanations paired with thoughtful analysis of landmark works.'
WHERE isbn = '9780714832470' AND description IS NULL;

UPDATE books
SET description = 'Based on the landmark BBC television series, Ways of Seeing examines how cultural assumptions, perspective, and modern media shape the way viewers interpret images. Through concise essays and visual sequences, it explores European oil painting alongside contemporary advertising. Readers are invited to look more critically at visual culture in everyday life.'
WHERE isbn = '9780140449334' AND description IS NULL;

UPDATE books
SET description = 'Karen Armstrong traces four millennia of monotheistic thought across Judaism, Christianity, and Islam, examining how believers, philosophers, and mystics have understood the divine. Rather than focusing on dogma alone, the book places religious ideas within their historical and cultural contexts. Readers gain a broad comparative overview of how faith traditions evolved and interacted.'
WHERE isbn = '9780345384560' AND description IS NULL;

UPDATE books
SET description = 'Mary Beard charts Rome''s transformation from an Iron Age village on the Tiber into a vast Mediterranean empire spanning centuries of political upheaval and cultural change. Drawing on inscriptions, archaeology, and classical texts, she examines citizenship, power, and daily life across Roman society. Readers can expect a lively, evidence-driven reassessment of familiar Roman myths and institutions.'
WHERE isbn = '9781631492228' AND description IS NULL;

UPDATE books
SET description = 'This historical study explores how the decentralized world of ancient Greek city-states achieved remarkable economic growth, urbanization, and cultural flourishing between 800 and 300 BCE. Combining archaeological evidence with political and institutional analysis, it examines how civic competition and participatory governance shaped classical Greece before the rise of Macedon. Readers gain a fresh perspective on the foundations of Greek prosperity.'
WHERE isbn = '9780198806998' AND description IS NULL;

UPDATE books
SET description = 'Using ten regional maps, Tim Marshall examines how mountains, rivers, coastlines, and climate constrain the choices of nations and shape modern geopolitics. Each chapter links physical terrain to historical borders, trade routes, and contemporary strategic tensions across the globe. Readers can expect a clear, engaging introduction to how geography influences world affairs.'
WHERE isbn = '9781501121470' AND description IS NULL;

-- 25 Arabic Novels (Naguib Mahfouz)
UPDATE books
SET description = 'رواية تاريخية تدور أحداثها في مصر الفرعونية خلال الأسرة السادسة، حيث تنشأ علاقة معقدة بين الفرعون الشاب مرنرع الثاني والراقصة الجميلة رادوبيس. تتشابك مشاعر الحب مع صراعات القصر والكهنة وغضب الشعب في أجواء تاريخية نابضة بالحياة. يقدم العمل قراءة إنسانية للصراع بين السلطة والعاطفة في مصر القديمة.'
WHERE isbn = '9789770915127' AND description IS NULL;

UPDATE books
SET description = 'تستحضر الرواية ملحمة تحرير مصر القديمة من حكم الهكسوس بقيادة أمراء طيبة، بدءاً من سقنن رع حتى أحمس. ترصد الأحداث روح المقاومة والصمود والتضحية في سبيل استعادة الكرامة والاستقلال الوطني. عمل تاريخي يجمع بين السرد الملحمي واستلهام قيم الحرية والانتماء.'
WHERE isbn = '9773160524' AND description IS NULL;

UPDATE books
SET description = 'تنتقل أسرة الموظف البسيط أحمد عاكف إلى حي خان الخليلي الشعبي هرباً من غارات الحرب العالمية الثانية على القاهرة. في هذا الحي العريق تتكشف طموحات الإخوة وتناقضات الطبقة الوسطى بين التقاليد والانفتاح على العالم الحديث. رواية اجتماعية ترسم بدقة ملامح القاهرة الشعبية ونبض سكانها.'
WHERE isbn = '9789770914922' AND description IS NULL;

UPDATE books
SET description = 'داخل زقاق قاهري ضيق في أربعينيات القرن العشرين، تتقاطع حيوات مجموعة من الشخصيات الشعبية المتباينة بين الطموح والرضا والتمرد على الفقر. تبرز حكاية حميدة الباحثة عن حياة أوسع خارج حدود الزقاق، وسط تحولات الحرب وتأثيرها على المجتمع المصري. صورة واقعية غنية بالتفاصيل الإنسانية لروح الحارة القاهرية.'
WHERE isbn = '9789770915165' AND description IS NULL;

UPDATE books
SET description = 'تغوص الرواية في الأعماق النفسية لشخصية كامل رؤبة لاظ، الشاب الخجول الذي نشأ في كنف أم مفرطة الحماية مما أورثه عزلة واضطراباً في مواجهة الحياة. يتتبع السرد محاولاته للخروج من شرنقة الخوف وبناء حياة مستقلة وعلاقة زوجية متوازنة. عمل نفسي دقيق يتناول أثر التربية والانغلاق على تكوين الإنسان.'
WHERE isbn = '9789770916094' AND description IS NULL;

UPDATE books
SET description = 'بعد وفاة عائلها فجأة، تواجه أسرة من الطبقة الوسطى الصغيرة قسوة الفقر وتحديات الحفاظ على مكانتها الاجتماعية في قاهرة الثلاثينيات. يسلك كل ابن وابنة طريقاً مختلفاً للنجاة والصعود، مما يكشف تباين القيم والطموحات داخل البيت الواحد. رواية واقعية مؤثرة عن الكفاح الاجتماعي وثمن الطموح.'
WHERE isbn = '9789770915875' AND description IS NULL;

UPDATE books
SET description = 'الجزء الأول من ثلاثية القاهرة الشهيرة، ويصور حياة أسرة السيد أحمد عبد الجواد في حي بين القصرين خلال سنوات الحرب العالمية الأولى وثورة 1919. يجمع السرد بين التناقض الحاد في شخصية الأب الصارم داخل بيته والمنفتح خارجه، وبين التحولات الوطنية والاجتماعية الكبرى. لوحة بانورامية حية لمصر في مطلع القرن العشرين.'
WHERE isbn = '9789770930816' AND description IS NULL;

UPDATE books
SET description = 'يواصل الجزء الثاني من الثلاثية مسيرة عائلة عبد الجواد في عشرينيات القرن العشرين، مع نضوج الأبناء وتبدّل الموازين داخل الأسرة والمجتمع. يبرز الصراع الفكري والوجداني لدى كمال عبد الجواد بين الإيمان والعلم والحب، في موازاة التغيرات السياسية في مصر. عمل عميق يتأمل انتقال الأجيال وتطور الوعي.'
WHERE isbn = '9789770930762' AND description IS NULL;

UPDATE books
SET description = 'يختتم الجزء الثالث من ثلاثية القاهرة رحلة الأسرة الممتدة عبر جيل الأحفاد بين منتصف الثلاثينيات وأربعينيات القرن العشرين. تنعكس التيارات السياسية والفكرية المتصارعة في مصر داخل البيت الواحد، حيث يتوزع الشباب بين رؤى متباينة للمستقبل. ختام ثري يرصد دورة الزمن وتبدّل القيم عبر الأجيال.'
WHERE isbn = '9789770930847' AND description IS NULL;

UPDATE books
SET description = 'رواية رمزية وفلسفية تمتد عبر أجيال متعاقبة في حارة مصرية أسسها الجد الجبلاوي، حيث يتكرر الصراع بين العدل والظلم والحق والقوة. تتابع الحكايات محاولات أبناء الحارة استعادة حقوقهم في الوقف والبحث عن معنى الوجود والمعرفة. عمل أدبي مركّب يفتح باب التأمل في تاريخ البشرية وسعيها نحو العدالة.'
WHERE isbn = '9789770915349' AND description IS NULL;

UPDATE books
SET description = 'يخرج سعيد مهران من السجن مثقلاً بشعور عميق بالخيانة بعد أن تخلّى عنه أقرب الناس إليه وتنكّروا للمبادئ التي آمن بها. ينطلق في رحلة مضطربة للبحث عن الثأر والعدل، ليجد نفسه محاصراً بين مطاردة الشرطة وصراعه الداخلي. رواية وجودية مشوّقة تستخدم تيار الوعي لرصد الاغتراب والخذلان.'
WHERE isbn = '9773161641' AND description IS NULL;

UPDATE books
SET description = 'تدور الرواية حول عيسى الدباغ، الشاب السياسي الطموح الذي ينهار عالمه ومكانته فجأة عقب تحولات عام 1952. ينتقل بين القاهرة والإسكندرية محاولاً التكيف مع واقع جديد لم يعد يجد فيه دوره القديم. دراسة نفسية واجتماعية للإنسان حين يفقد سنده الاجتماعي ويبحث عن بداية جديدة.'
WHERE isbn = '9789770930854' AND description IS NULL;

UPDATE books
SET description = 'بعد وفاة أمه، ينطلق صابر الرحيمي في رحلة بحث عن والده المجهول أملاً في العثور على الكرامة والحرية والأمان المفقود. تقوده الرحلة إلى القاهرة حيث يواجه اختبارات أخلاقية صعبة بين طريق العمل وطريق الاختصار المحفوف بالمخاطر. رواية رمزية مكثفة عن البحث عن الهوية والانتماء.'
WHERE isbn = '9789770914991' AND description IS NULL;

UPDATE books
SET description = 'يعيش المحامي الناجح عمر الحمزاوي أزمة وجودية حادة رغم استقراره المادي والأسري، بعدما يفقد الشغف بالعمل والحياة اليومية. يشرع في رحلة باحثة عن معنى مطلق وطمأنينة روحية مفقودة، متقلباً بين الذكريات والفن والتأمل. رواية فلسفية تتأمل فراغ الروح وسط ضجيج النجاح المادي.'
WHERE isbn = '9773160106' AND description IS NULL;

UPDATE books
SET description = 'تجتمع مجموعة من المثقفين والموظفين ليلاً داخل عوامة على نهر النيل هرباً من إحباطات الواقع اليومي وضغوط الحياة السياسية والاجتماعية في الستينيات. تدور بينهم حوارات ساخرة وعبثية تكشف أزمة المثقف وعزلته عن هموم المجتمع، إلى أن يضعهم حادث مفاجئ أمام حقيقة أنفسهم. عمل نقدي لاذع يمزج الرمزية بالتأمل الاجتماعي.'
WHERE isbn = '9789770915899' AND description IS NULL;

UPDATE books
SET description = 'في بنسيون ميرامار بمدينة الإسكندرية، تلتقي شخصيات تنتمي إلى طبقات وخلفيات اجتماعية وفكرية متباينة حول الفتاة الريفية الشابة زهرة. تُروى الأحداث من أربع زوايا مختلفة، ليكشف كل راوٍ رؤيته الخاصة للوقائع وللتحولات التي عاشتها مصر في الستينيات. رواية متعددة الأصوات تبرز تباين الحقيقة بتعدد وجهات النظر.'
WHERE isbn = '9789770915172' AND description IS NULL;

UPDATE books
SET description = 'داخل مقهى الكرنك الصغير في قلب القاهرة، تتجمع مجموعة من الشباب الجامعيين والمثقفين في السنوات الحرجة التي سبقت وتلت عام 1967. ترصد الرواية أثر القمع وتقييد الحريات على أحلام جيل كامل من خلال شهادات رواد المقهى. عمل سياسي وإنساني مكثف يسلط الضوء على قيمة الكرامة والحرية.'
WHERE isbn = '9789770915134' AND description IS NULL;

UPDATE books
SET description = 'يتابع العمل سيرة الموظف الصغير عثمان بيومي الذي يكرّس حياته كلها لهدف واحد هو الارتقاء في السلم الوظيفي حتى بلوغ منصب المدير العام. في سبيل هذا الطموح الجارف يضحي بالحب والبساطة والعلاقات الإنسانية الدافئة. رواية فلسفية تتأمل البيروقراطية وثمن الهوس بالمنصب والمكانة.'
WHERE isbn = '9789770915110' AND description IS NULL;

UPDATE books
SET description = 'ملحمة روائية تمتد عبر عشر حكايات مترابطة لأجيال أسرة عاشور الناجي في حارة مصرية خالدة ترمز إلى العالم الإنساني بأسره. تتناول الحكايات صراع الخير والشر، والفتونة والسلطة، وتقلب القيم بين جيل وآخر، على وقع أناشيد التكية الغامضة. من أعمق الأعمال العربية التي تستكشف العدالة والمصير البشري.'
WHERE isbn = '9789770915226' AND description IS NULL;

UPDATE books
SET description = 'داخل فرقة مسرحية قاهرية، يكتشف الممثلون أن المسرحية الجديدة التي يستعدون لعرضها تكشف أسرارهم وخفاياهم الشخصية أمام الجميع. تُروى القصة عبر أربع شهادات متقاطعة تتداخل فيها الحقيقة بالتمثيل والادعاء. رواية مشوقة تمزج بين عالم المسرح وتشريح النفس البشرية.'
WHERE isbn = '9789773164690' AND description IS NULL;

UPDATE books
SET description = 'تبدأ الرواية من حيث انتهت حكايات ألف ليلة وليلة، لتقدم عالماً سحرياً تتداخل فيه الحكاية الشعبية بالرمزية السياسية والفلسفية. عبر شخصيات الحي والسلطان والجن والمشايخ، تستكشف الرواية صراع السلطة والعدالة واختبار النفس أمام الفتنة والمعرفة. عمل خيالي ثري يستلهم التراث العربي برؤية معاصرة.'
WHERE isbn = '9789770930779' AND description IS NULL;

UPDATE books
SET description = 'ينطلق الشاب قنديل العناتي، الملقب بابن فطومة، في رحلة طويلة عبر بلدان متخيلة بحثاً عن المعرفة والمجتمع العادل والكمال الإنساني. يمر خلال أسفاره بأنظمة حكم ومجتمعات متباينة القيم، متأملاً ما تحققه كل تجربة وما تخفق فيه. رواية رمزية تستلهم أدب الرحلات لطرح أسئلة الحرية والعدل والحضارة.'
WHERE isbn = '9789770914908' AND description IS NULL;

UPDATE books
SET description = 'يجوب الشاب مري مون أرجاء مصر القديمة ليجمع شهادات أربعة عشر شاهداً عاصروا الفرعون أخناتون ودعوته الدينية المثيرة للجدل. تتباين الروايات بين الإعجاب والرفض والاتهام، فتترك للقارئ مهمة استخلاص الحقيقة من بين الأصوات المتعارضة. رواية تاريخية مبتكرة تتأمل نسبية الحقيقة وصناعة التاريخ.'
WHERE isbn = '9771101366' AND description IS NULL;

UPDATE books
SET description = 'تتناول الرواية القصيرة حياة أسرة مصرية من الطبقة الوسطى في مطلع الثمانينيات، وسط ضغوط التحولات الاقتصادية والاجتماعية المتسارعة. عبر ثلاثة أصوات من أجيال مختلفة داخل البيت الواحد، ترصد القصة أحلام الشباب وتحديات الزواج والاستقرار بالتوازي مع أجواء سياسية مشحونة. لوحة مكثفة لتحولات المجتمع المصري المعاصر.'
WHERE isbn = '9789770914953' AND description IS NULL;

UPDATE books
SET description = 'تتبع الرواية تاريخ ثلاث أسر قاهرية متصاهرة عبر قرنين من تاريخ مصر الحديث، منذ الحملة الفرنسية وحتى أواخر القرن العشرين. جاءت فصولها مرتبة ترتيباً أبجدياً بأسماء الشخصيات في بناء فني فريد يجمع بين السيرة والتاريخ الاجتماعي. عمل بانورامي غني يتأمل تعاقب الأجيال وتحولات الزمن.'
WHERE isbn = '9771102885' AND description IS NULL;

COMMIT;
