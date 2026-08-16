import { Product, Review } from '../types';

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
  name: 'Escova Elétrica a Vapor para Cães e Gatos | Remove Pelos, Massageia e Desembaraça',
  price: 39.90,
  originalPrice: 79.90,
  rating: 4.8,
  reviewCount: 142,
  images: [
    'https://http2.mlstatic.com/D_NQ_NP_924543-MLM86199310860_062025-O.webp',
    'https://down-br.img.susercontent.com/file/br-11134207-7r98o-m1719x7za4pa4e',
    'https://images.tcdn.com.br/img/img_prod/1229254/90_escova_a_vapor_3_em_1_chalesco_23391_2_9242270bf982a93b92dc98a67d377ac2.jpeg',
  ],
    category: 'dog',
    tag: 'Mais Vendido',
    description: 'A Escova Elétrica a Vapor Petzora revolucionou o cuidado com os pelos de cães e gatos. Utilizando tecnologia de micro-vaporização, ela penetra suavemente na pelagem para soltar os pelos mortos sem puxar ou machucar a pele do seu pet. Ao mesmo tempo, massageia a pele estimulando a circulação sanguínea, promovendo um pelo muito mais brilhoso, sedoso e saudável. Perfeita para acalmar seu amigo de quatro patas enquanto mantém a sua casa livre de pelos indesejados.',
    benefits: [
      'Remoção eficiente de até 95% dos pelos soltos',
      'Tecnologia de vapor frio que hidrata os fios e evita eletricidade estática',
      'Massageia e melhora a saúde da pele do pet',
      'Bateria recarregável via USB com longa duração',
      'Cerdas de silicone macio de grau médico para máxima segurança'
    ],
    specifications: {
      'Material': 'Plástico ABS premium e Silicone hipoalergênico',
      'Alimentação': 'USB Recarregável (Cabo incluso)',
      'Capacidade do Reservatório': '20ml',
      'Indicado para': 'Cães e Gatos de todos os portes e tipos de pelo',
      'Dimensões': '12cm x 7cm x 6cm'
    },
    stock: 45,
    questions: [
      { question: 'O vapor é quente? Pode queimar meu pet?', answer: 'Não! O vapor gerado é 100% frio e seguro, utilizando tecnologia ultrassônica. É totalmente seguro e confortável para cães e gatos de qualquer idade.' },
      { question: 'Preciso adicionar água filtrada?', answer: 'Recomendamos o uso de água limpa e filtrada para evitar acúmulo de resíduos minerais no bico vaporizador, prolongando a vida útil do aparelho.' },
      { question: 'Pode ser usada com essência ou perfume?', answer: 'Sim, você pode adicionar 1 a 2 gotas de colônia específica para pets (sem álcool) diluídas na água para deixar seu pet cheiroso!' }
    ]
  },
  {
    id: 'prod-2',
    name: 'Coleira Retrátil para Cães com Trava de Segurança | Passeios Mais Livres e Seguros',
    price: 59.90,
    originalPrice: 99.90,
    rating: 4.7,
    reviewCount: 98,
    images: [
      'https://http2.mlstatic.com/D_NQ_NP_652749-CBT83042170147_032025-O.webp',
      'https://encrypted-tbn3.gstatic.com/images?q=tbn:ANd9GcQATHakYJczX1bsN-nYqAel28XW-ye3HZ1EW2fg_7LbG1rYQB_x',
      'https://m.media-amazon.com/images/I/51EZgBrVoTL.jpg',
    ],
    category: 'dog',
    tag: 'Destaque',
    description: 'Ofereça ao seu cão a liberdade que ele deseja sem abrir mão do controle e da segurança. A Guia Retrátil Petzora possui um sistema de travamento patenteado extremamente rápido, que responde instantaneamente ao toque do seu polegar. Sua fita de nylon ultra-resistente não embola e estica suavemente, proporcionando um passeio fluido, prazeroso e confortável para você e seu melhor amigo.',
    benefits: [
      'Cabo ergonômico emborrachado com pegada antiderrapante',
      'Sistema de freio e trava com acionamento em apenas um clique',
      'Fita de nylon de alta resistência anti-embaraço (360 graus)',
      'Suporta puxões repentinos com amortecimento integrado',
      'Ganchos de metal cromado super-resistentes'
    ],
    specifications: {
      'Comprimento da Fita': '5 metros',
      'Peso Suportado': 'Até 25kg (Portes Pequeno e Médio)',
      'Material da Fita': 'Nylon Trançado Reforçado',
      'Material do Corpo': 'Plástico ABS com detalhes emborrachados',
      'Mecanismo': 'Mola de aço inoxidável premium de alta durabilidade'
    },
    stock: 28,
    questions: [
      { question: 'A fita embola se o cachorro girar muito?', answer: 'Não. Nosso design inclui um bocal guia anti-embaraço com rotação de 360°, impedindo que a fita se dobre ou trave dentro do mecanismo.' },
      { question: 'Serve para cães grandes e fortes?', answer: 'Este modelo é recomendado para pets de até 25kg. Para cães de porte gigante, recomendamos o uso de guias fixas de alta resistência.' }
    ]
  },
  {
    id: 'prod-3',
    name: 'Comedouro e Bebedouro Automático para Cães | Alimentação Prática e Contínua',
    price: 99.90,
    originalPrice: 189.90,
    rating: 4.9,
    reviewCount: 64,
    images: [
      'https://down-br.img.susercontent.com/file/br-11134207-7r98o-mc2d2ehr9ig754',
      'https://http2.mlstatic.com/D_NQ_NP_614241-MLB88619271082_072025-O.webp',
      'https://m.media-amazon.com/images/I/41jOEiQs-LL._AC_UF350,350_QL80_.jpg'
    ],
    category: 'dog',
    tag: 'Premium',
    description: 'Mantenha seu cão bem alimentado e hidratado mesmo quando você estiver fora de casa. Este dispensador duplo inteligente utiliza a gravidade para repor a água e a ração de forma contínua, mantendo o alimento sempre fresco e protegido de impurezas. Perfeito para tutores com rotina dinâmica que se preocupam com a saúde e o bem-estar alimentar de seus pets.',
    benefits: [
      'Abastecimento automático por gravidade (não precisa de energia elétrica)',
      'Reservatórios transparentes para fácil controle de níveis',
      'Válvula anti-vazamento no bebedouro que mantém a água limpa',
      'Base antiderrapante para evitar tombamentos e sujeiras',
      'Totalmente desmontável, facilitando muito a higienização'
    ],
    specifications: {
      'Capacidade do Bebedouro': '1,5 Litros',
      'Capacidade do Comedouro': '2,0 kg de Ração Seca',
      'Material': 'Polipropileno de grau alimentício livre de BPA',
      'Cor': 'Creme com Preto (Bege)',
      'Dimensões': '32cm x 28cm x 15cm'
    },
    stock: 15,
    questions: [
      { question: 'Precisa de pilhas ou tomada?', answer: 'Não! Funciona 100% por gravidade física. À medida que o cão bebe ou come, o reservatório libera mais água e ração de forma segura.' },
      { question: 'A ração não fica murcha no reservatório?', answer: 'Não, a tampa do reservatório de ração é hermética e possui ótima vedação para manter os grãos sempre crocantes e aromáticos.' }
    ]
  },
  {
    id: 'prod-4',
    name: 'Brinquedo Mordedor para Cães | Diversão, Estímulo e Saúde Bucal',
    price: 34.90,
    originalPrice: 59.90,
    rating: 4.6,
    reviewCount: 115,
    images: [
      'https://lojasmel1.vtexassets.com/arquivos/ids/223050-300-300?v=638574262389200000&width=300&height=300&aspect=true',
      'https://http2.mlstatic.com/D_NQ_NP_607942-MLB98171633479_112025-O.webp',
      'https://m.media-amazon.com/images/I/71oBVgaepIL._AC_UF1000,1000_QL80_.jpg'
    ],
    category: 'dog',
    tag: 'Saúde Bucal',
    description: 'O Mordedor Petzora foi desenvolvido por especialistas em comportamento canino. Suas ranhuras tridimensionais limpam os dentes do seu cão enquanto ele rói, prevenindo o tártaro e a gengivite. Fabricado em borracha natural atóxica e extremamente durável, possui compartimento interno para colocar petiscos ou pastas, mantendo seu cão entretido e mentalmente estimulado por horas.',
    benefits: [
      'Previne o acúmulo de tártaro e limpa os dentes de forma divertida',
      'Borracha natural extremamente resistente e 100% atóxica',
      'Compartimento para ração úmida, patê ou petiscos',
      'Combate a ansiedade, estresse e o hábito de roer móveis',
      'Textura agradável que massageia as gengivas sensíveis'
    ],
    specifications: {
      'Material': 'Borracha natural de alta resistência',
      'Livre de BPA': 'Sim, 100% Atóxico',
      'Tamanho': 'Médio (14cm de comprimento)',
      'Indicado para': 'Cães de pequeno a grande porte',
      'Sabor': 'Suave aroma de menta para hálito fresco'
    },
    stock: 50,
    questions: [
      { question: 'Meu cachorro destrói tudo, esse brinquedo dura?', answer: 'Nosso mordedor é feito de borracha maciça de alta resistência e dura muito mais que brinquedos comuns. Porém, nenhum brinquedo é indestrutível e recomendamos supervisionar o uso nos primeiros dias.' },
      { question: 'Como coloco pasta ou petiscos?', answer: 'Há uma fenda central com cerdas internas. Você pode rechear com pasta de amendoim integral para cães, sachê úmido ou ração seca para desafiar seu pet.' }
    ]
  },
  {
    id: 'prod-5',
    name: 'Brinquedo de Pelúcia em Formato de Macaco para Cães | Macio, Divertido e Interativo',
    price: 42.90,
    originalPrice: 69.90,
    rating: 4.8,
    reviewCount: 78,
    images: [
      'https://m.media-amazon.com/images/I/61CiXWEWo-L.jpg',
      'https://http2.mlstatic.com/D_NQ_NP_908033-MLB86094480650_062025-O.webp',
      'https://encrypted-tbn2.gstatic.com/images?q=tbn:ANd9GcQ65-18UbYZecyYPY-CQ4pzNqNVwTTME8OeGdobfSFSL4Hz2NO0'
    ],
    category: 'dog',
    tag: 'Mais Fofo',
    description: 'O melhor companheiro para as sonecas e brincadeiras do seu cão! O Macaco de Pelúcia Petzora é feito com tecido de camada dupla reforçada e costuras duplas para maior durabilidade. Possui um dispositivo sonoro (squeaker) interno que faz barulho ao ser apertado, despertando o instinto caçador do pet de forma saudável e divertida. Ideal para cães que gostam de carregar seus brinquedos para todos os lados.',
    benefits: [
      'Squeaker interno que emite som divertido e estimulante',
      'Pelúcia ultra macia de alta qualidade para aconchego e sonecas',
      'Costuras reforçadas para maior durabilidade contra mordidas',
      'Sem partes plásticas pequenas coladas (olhos e nariz bordados)',
      'Fácil de lavar (pode ir à máquina no ciclo delicado)'
    ],
    specifications: {
      'Personagem': 'Macaco Simpático',
      'Dimensões': '25cm x 15cm x 8cm',
      'Material': 'Poliéster premium com forro reforçado',
      'Sonoro': 'Sim (Aperte para emitir som)',
      'Indicação': 'Cães de todos os portes'
    },
    stock: 35,
    questions: [
      { question: 'Tem perigo do cachorro engolir os olhos ou nariz?', answer: 'Não, todos os detalhes faciais do Macaco são bordados industrialmente com fios macios, sem partes rígidas ou botões colados.' },
      { question: 'O som interno para de funcionar após lavagem?', answer: 'Não, o apito interno é selado e resistente à água, mantendo-se ativo mesmo após a lavagem na máquina no modo suave.' }
    ]
  },
  {
    id: 'prod-6',
    name: 'Brinquedo de Pelúcia em Formato de Porquinho para Cães | Macio, Divertido e Interativo',
    price: 39.90,
    originalPrice: 69.90,
    rating: 4.7,
    reviewCount: 56,
    images: [
      'https://http2.mlstatic.com/D_NQ_NP_968238-MLB86094486512_062025-O.webp',
      'https://img.ltwebstatic.com/v4/j/spmp/2025/08/23/1e/17559138529dcf6a4572be0a52a94835b5c1d3c223_thumbnail_750x999.jpg',
      'https://http2.mlstatic.com/D_NQ_NP_691848-MLB93682164592_102025-O.webp'
    ],
    category: 'dog',
    tag: 'Fofura',
    description: 'O Porquinho de Pelúcia Petzora une diversão visual com interatividade física. Com corpo gordinho e fofinho, ele é ideal para cães de todos os tamanhos morderem e carregarem. Equipado com o amado "squeaker" que faz som ao ser pressionado, ele ajuda a canalizar a energia do pet, acalmando filhotes agitados e servindo como um maravilhoso travesseirinho aconchegante para as horas de descanso.',
    benefits: [
      'Textura aveludada super confortável e calmante',
      'Apito interno interativo que diverte o cão',
      'Estrutura projetada para aguentar chacoalhadas e carregamento',
      'Segurança total com olhos e focinho bordados com perfeição',
      'Enchimento de fibra siliconada atóxica e hipoalergênica'
    ],
    specifications: {
      'Personagem': 'Porquinho Rosa',
      'Dimensões': '22cm x 14cm x 10cm',
      'Material': 'Pelúcia Soft de Poliéster',
      'Sonoro': 'Sim (Squeaker interno)',
      'Portes recomendados': 'Cães pequenos, médios e grandes'
    },
    stock: 22,
    questions: [
      { question: 'Serve para filhotes?', answer: 'É maravilhoso para filhotes! O tecido soft ajuda a imitar o aconchego dos irmãos de ninhada e acalma bastante a ansiedade da separação.' },
      { question: 'Posso lavar na máquina?', answer: 'Sim, coloque dentro de um saquinho de lavagem de roupas delicadas e utilize sabão neutro para maior durabilidade.' }
    ]
  },
  {
    id: 'prod-7',
    name: 'Kit com 2 Brinquedos de Pelúcia para Cães | Macaco + Porquinho Interativos',
    price: 79.90,
    originalPrice: 139.80,
    rating: 4.9,
    reviewCount: 184,
    images: [
      'https://down-br.img.susercontent.com/file/sg-11134201-7raug-mavad6smyk8je8',
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ8pqMD4MDWJK-pouLaySAFlf9JTQ5GA5Nu5v7t7Q_mCoyg8bgu',
      'https://encrypted-tbn1.gstatic.com/images?q=tbn:ANd9GcQFWGIpbnanHL7u9ijosXOKMlEplih8eT6_n4bcJCLo_YH9P3VA'
    ],
    category: 'dog',
    tag: 'Melhor Custo-Benefício',
    description: 'Dobre a alegria do seu pet e economize! Este Kit Exclusivo da Petzora reúne nossos dois brinquedos de pelúcia campeões de vendas: o divertido Macaco e o adorável Porquinho. Os dois brinquedos possuem squeakers internos, costuras duplas reforçadas e são confeccionados em materiais ultra-macios e atóxicos. Excelente escolha para presentear seu companheiro ou para residências com mais de um cachorro.',
    benefits: [
      'Super desconto comprando o Kit completo',
      'Dois brinquedos interativos com apito sonoro próprio',
      'Diversão em dobro para alternar o estímulo do cão',
      'Extremamente seguros, sem pecinhas coladas que se soltam',
      'Maciez extrema combinada com costuras internas reforçadas'
    ],
    specifications: {
      'Conteúdo do Kit': '1 Pelúcia Macaco + 1 Pelúcia Porquinho',
      'Material': 'Poliéster Soft de dupla camada',
      'Sonoro': 'Ambos possuem Squeaker interno',
      'Lavável': 'Sim, 100% laváveis na máquina',
      'Embalagem': 'Acompanha sacola de presente Petzora Ecológica'
    },
    stock: 40,
    questions: [
      { question: 'Vem exatamente um de cada?', answer: 'Sim! O kit é composto por um Macaco Pelúcia de 25cm e um Porquinho Pelúcia de 22cm.' },
      { question: 'A embalagem serve para presente?', answer: 'Com certeza! O kit é enviado dentro de uma embalagem especial Petzora com visor transparente e fechamento em cordão rústico.' }
    ]
  },
  {
    id: 'prod-8',
    name: 'Alimentador Automático Inteligente Wi-Fi NEWPET 2L',
    price: 299.99,
    originalPrice: 399.99,
    rating: 4.9,
    reviewCount: 87,
    images: [
      'https://http2.mlstatic.com/D_Q_NP_811861-MLA94997799004_102025-O.webp',
      'https://http2.mlstatic.com/D_NQ_NP_787291-MLB81424996818_122024-O.webp',
      'https://http2.mlstatic.com/D_NQ_NP_702154-MLA105840276213_012026-O.webp'
    ],
    category: 'dog',
    tag: 'Lançamento',
    description: 'Alimente seu pet com precisão e praticidade, de qualquer lugar do mundo! O Alimentador Automático Inteligente Wi-Fi NEWPET de 2L permite que você agende horários e porções de alimentação diretamente pelo smartphone. Com design moderno, reservatório seguro contra patinhas curiosas e alimentação via cabo e bateria (caso falte energia), é a solução definitiva para tutores modernos que buscam garantir o bem-estar alimentar de seus cães ou gatos mesmo à distância.',
    benefits: [
      'Conexão Wi-Fi com agendamento e controle completo via aplicativo de celular',
      'Configuração flexível de horários e tamanhos de porções personalizadas',
      'Capacidade ideal de 2 Litros para cães de pequeno/médio porte e gatos',
      'Sistema duplo de alimentação: tomada (USB) e pilhas de segurança para caso de falta de luz',
      'Tampa com trava de segurança para manter a ração fresca e evitar vazamentos ou roubos pelo pet'
    ],
    specifications: {
      'Capacidade do Reservatório': '2,0 Litros (aprox. 1,2kg de ração seca)',
      'Conectividade': 'Wi-Fi 2.4 GHz',
      'Alimentação': 'Cabo USB (incluso) e/ou 4 Pilhas AA de segurança (não inclusas)',
      'Material': 'Plástico ABS alimentício premium e livre de BPA',
      'Compatibilidade de ração': 'Apenas grãos secos de 2mm a 12mm',
      'Dimensões': '23cm x 17cm x 17cm'
    },
    stock: 18,
    questions: [
      { question: 'Funciona se a internet cair?', answer: 'Sim! Os agendamentos ficam salvos na memória interna do aparelho. Mesmo que o Wi-Fi caia, o alimentador continuará liberando as porções nos horários configurados.' },
      { question: 'Qual o tamanho de grão recomendado?', answer: 'É indicado para rações secas com grãos de 2mm a 12mm de diâmetro. Não utilize rações úmidas ou petiscos úmidos.' },
      { question: 'O aplicativo é compatível com Android e iOS?', answer: 'Sim! O aplicativo oficial é totalmente gratuito e compatível com smartphones Android e iPhones.' }
    ]
  }
];

export const MOCK_REVIEWS: Record<string, Review[]> = {
  'prod-1': [
    {
      id: 'rev-1-1',
      userName: 'Mariana Silva',
      rating: 5,
      date: '15/06/2026',
      comment: 'Estou simplesmente apaixonada! Meu gatinho que odeia banho amou essa escova, o vapor relaxa muito ele e sai MUITO pelo! Sensacional!',
      verified: true,
      likes: 24,
      images: ['https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=150&q=80']
    },
    {
      id: 'rev-1-2',
      userName: 'Carlos Eduardo',
      rating: 5,
      date: '02/06/2026',
      comment: 'Muito boa! Tenho um Golden e ajudou muito a controlar os pelos pela casa. O vapor é geladinho e ele fica deitado recebendo massagem. Recomendo.',
      verified: true,
      likes: 18
    },
    {
      id: 'rev-1-3',
      userName: 'Beatriz Costa',
      rating: 4,
      date: '28/05/2026',
      comment: 'Funciona perfeitamente. Só achei o reservatório um pouco pequeno para o tamanho do meu cachorro, mas atende super bem.',
      verified: true,
      likes: 5
    }
  ],
  'prod-2': [
    {
      id: 'rev-2-1',
      userName: 'Renato M.',
      rating: 5,
      date: '10/06/2026',
      comment: 'A guia é excelente, fita muito resistente e a trava responde na hora. Me sinto muito seguro passeando com meu bulldog.',
      verified: true,
      likes: 12
    },
    {
      id: 'rev-2-2',
      userName: 'Juliana P.',
      rating: 4,
      date: '04/06/2026',
      comment: 'Muito boa qualidade. O cabo emborrachado é ótimo e a cor laranja é linda, bem viva!',
      verified: true,
      likes: 3
    }
  ],
  'prod-3': [
    {
      id: 'rev-3-1',
      userName: 'Felipe Santana',
      rating: 5,
      date: '20/06/2026',
      comment: 'Excelente aquisição! Agora posso ir trabalhar tranquilo que sei que a ração e a água estão garantidas e limpas. Material de primeira.',
      verified: true,
      likes: 31,
      images: ['https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=150&q=80']
    },
    {
      id: 'rev-3-2',
      userName: 'Camila G.',
      rating: 5,
      date: '18/06/2026',
      comment: 'Amei muito! A válvula de água funciona perfeitamente, não vaza nada na cozinha. Super fácil de abastecer.',
      verified: true,
      likes: 9
    }
  ],
  'prod-4': [
    {
      id: 'rev-4-1',
      userName: 'Patrícia Lima',
      rating: 5,
      date: '24/06/2026',
      comment: 'Meu cachorro destrói tudo em minutos, mas esse mordedor está resistindo bravamente há duas semanas! Coloco patê dentro e ele fica entretido por horas.',
      verified: true,
      likes: 42,
      images: ['https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=150&q=80']
    },
    {
      id: 'rev-4-2',
      userName: 'Bruno Rocha',
      rating: 4,
      date: '11/06/2026',
      comment: 'Limpa bem os dentes mesmo. Notei melhora no hálito por conta do sabor de menta. Recomendo.',
      verified: true,
      likes: 14
    }
  ],
  'prod-5': [
    {
      id: 'rev-5-1',
      userName: 'Aline Oliveira',
      rating: 5,
      date: '29/06/2026',
      comment: 'É o brinquedo favorito da minha maltês! Ela carrega esse macaquinho para todo lugar e dorme com a cabeça nele. Muito macio!',
      verified: true,
      likes: 22,
      images: ['https://images.unsplash.com/photo-1544568100-847a948585b9?auto=format&fit=crop&w=150&q=80']
    }
  ],
  'prod-6': [
    {
      id: 'rev-6-1',
      userName: 'Daniel Souza',
      rating: 5,
      date: '01/07/2026',
      comment: 'Super gordinho e fofo! O apito faz um barulho bem engraçado e meu cão adora. Qualidade fantástica, as costuras são fortes.',
      verified: true,
      likes: 15
    }
  ],
  'prod-7': [
    {
      id: 'rev-7-1',
      userName: 'Cláudia Regina',
      rating: 5,
      date: '02/07/2026',
      comment: 'Melhor compra de todas! O preço desse kit é excelente. Meus dois filhotes ganharam um brinquedo cada e adoraram. Recomendo fortemente!',
      verified: true,
      likes: 56,
      images: [
        'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=150&q=80',
        'https://images.unsplash.com/photo-1518717758536-85ae29035b6d?auto=format&fit=crop&w=150&q=80'
      ]
    }
  ],
  'prod-8': [
    {
      id: 'rev-8-1',
      userName: 'Lucas B.',
      rating: 5,
      date: '05/08/2026',
      comment: 'Sensacional! Configurei as porções no aplicativo e agora não preciso me preocupar se vou chegar tarde. O Wi-Fi conecta muito fácil e é super seguro.',
      verified: true,
      likes: 12
    },
    {
      id: 'rev-8-2',
      userName: 'Paula M.',
      rating: 5,
      date: '03/08/2026',
      comment: 'Produto excelente, design lindo que combina com a cozinha. O sistema de pilhas de backup me deixa muito tranquila.',
      verified: true,
      likes: 8
    }
  ]
};
