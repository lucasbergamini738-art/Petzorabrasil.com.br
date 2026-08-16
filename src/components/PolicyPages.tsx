import React from 'react';
import { ShieldCheck, Scale, ArrowLeft, Heart, Info, HelpCircle } from 'lucide-react';

interface PolicyPagesProps {
  pageType: string;
  onBack: () => void;
}

export default function PolicyPages({ pageType, onBack }: PolicyPagesProps) {
  
  const renderContent = () => {
    switch (pageType) {
      
      case 'sobre':
        return (
          <div className="space-y-6">
            <h1 className="text-3xl font-extrabold text-gray-900 font-display">Quem Somos</h1>
            <p className="text-sm text-gray-600 leading-relaxed">
              Bem-vindo à <strong className="text-gray-900">Petzora</strong>, onde acreditamos que nossos animais de estimação não são apenas mascotes – eles são membros valiosos e insubstituíveis da nossa família. 
            </p>
            <p className="text-sm text-gray-600 leading-relaxed">
              Nascemos com a missão de oferecer soluções inovadoras de alta qualidade que facilitem a rotina dos tutores e promovam momentos incríveis de alegria e bem-estar para cães e gatos em todo o Brasil. Cada produto de nosso catálogo passa por um rígido processo de seleção, testado para garantir máxima segurança e durabilidade.
            </p>
            <p className="text-sm text-gray-600 leading-relaxed">
              Unimos tecnologia de ponta, atendimento humanizado e uma curadoria apaixonada por pets para entregar uma experiência de compra ágil, segura e memorável. Conte conosco para fazer seu pet ainda mais feliz!
            </p>
            <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 flex items-center space-x-3 text-xs text-blue-800">
              <Heart size={20} className="text-orange-500 shrink-0" />
              <span><strong>Petzora:</strong> Tudo para quem faz parte da nossa e da sua família.</span>
            </div>
          </div>
        );

      case 'pol-frete':
        return (
          <div className="space-y-6">
            <h1 className="text-3xl font-extrabold text-gray-900 font-display">Política de Frete e Entrega</h1>
            <p className="text-sm text-gray-600 leading-relaxed">
              Nossa prioridade é entregar seus pedidos com o máximo de agilidade, segurança e transparência. 
            </p>
            <h3 className="font-bold text-gray-900 text-sm">1. Prazos de Postagem</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Após a confirmação do pagamento, todos os pedidos são processados, embalados com carinho e despachados em até <strong>24 horas úteis</strong>.
            </p>
            <h3 className="font-bold text-gray-900 text-sm">2. Métodos de Envio</h3>
            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1.5">
              <li><strong>Correios PAC (Entrega Padrão):</strong> Disponível para todo o Brasil. Prazo médio de 4 a 8 dias úteis.</li>
              <li><strong>Correios Sedex (Entrega Expressa):</strong> Recomendado para capitais e regiões metropolitanas. Prazo médio de 1 a 3 dias úteis.</li>
            </ul>
            <h3 className="font-bold text-gray-900 text-sm">3. Frete Grátis Promocional</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Oferecemos <strong>Frete Grátis</strong> para todas as compras cujo subtotal de produtos seja igual ou superior a <strong>R$ 99,00</strong>. O frete grátis é enviado na modalidade de Entrega Padrão.
            </p>
          </div>
        );

      case 'pol-troca':
        return (
          <div className="space-y-6">
            <h1 className="text-3xl font-extrabold text-gray-900 font-display">Trocas e Devoluções</h1>
            <p className="text-sm text-gray-600 leading-relaxed">
              Na Petzora, prezamos pela satisfação total do tutor e do pet. Caso queira realizar uma troca ou devolução, nossa política é baseada integralmente no Código de Defesa do Consumidor brasileiro.
            </p>
            <h3 className="font-bold text-gray-900 text-sm">1. Direito de Arrependimento</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Você tem até <strong>7 dias corridos</strong> após o recebimento do produto para solicitar a devolução por arrependimento sem custos adicionais. O produto deve estar sem marcas de uso, na embalagem original e acompanhado de todos os acessórios.
            </p>
            <h3 className="font-bold text-gray-900 text-sm">2. Troca por Defeito de Fabricação</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Oferecemos garantia de <strong>90 dias</strong> contra defeitos de fabricação. Para acionar, envie um e-mail para <span className="text-blue-600">suporte@petzora.com.br</span> anexando fotos ou vídeos claros do problema para que nossa equipe faça a análise imediata.
            </p>
          </div>
        );

      case 'pol-reembolso':
        return (
          <div className="space-y-6">
            <h1 className="text-3xl font-extrabold text-gray-900 font-display">Política de Reembolso</h1>
            <p className="text-sm text-gray-600 leading-relaxed">
              Garantimos o ressarcimento rápido de valores pagos nos casos de arrependimento homologado ou devoluções por defeito sem estoque para reposição.
            </p>
            <h3 className="font-bold text-gray-900 text-sm">1. Pagamentos via PIX</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              O reembolso será transferido diretamente para a chave PIX vinculada à conta do comprador em até <strong>48 horas úteis</strong> após a homologação física do item em nossa central logística.
            </p>
            <h3 className="font-bold text-gray-900 text-sm">2. Pagamentos via Cartão de Crédito</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              A solicitação de estorno é encaminhada de forma automática ao banco emissor do cartão. O crédito do valor dependerá das políticas internas da operadora, podendo surgir na fatura corrente ou nas duas faturas subsequentes ao cancelamento.
            </p>
          </div>
        );

      case 'pol-privacidade':
        return (
          <div className="space-y-6">
            <h1 className="text-3xl font-extrabold text-gray-900 font-display flex items-center gap-2">
              <ShieldCheck className="text-green-600 shrink-0" size={28} />
              <span>Política de Privacidade e LGPD</span>
            </h1>
            <p className="text-sm text-gray-600 leading-relaxed">
              Sua privacidade é inegociável. A Petzora adota procedimentos rigorosos e seguros alinhados à <strong>Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018)</strong>.
            </p>
            <h3 className="font-bold text-gray-900 text-sm">1. Quais dados coletamos?</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Coletamos apenas informações estritamente necessárias para a emissão de notas fiscais, faturamento de transações financeiras e envio correto dos produtos adquiridos (Nome, CPF, Endereço de Entrega, E-mail, Celular).
            </p>
            <h3 className="font-bold text-gray-900 text-sm">2. Segurança e Criptografia</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Todas as informações são transmitidas sob conexões seguras criptografadas (HTTPS / SSL de 256 bits), protegendo seus dados pessoais contra acesso não autorizado ou vazamento. As senhas dos usuários cadastrados são devidamente criptografadas no banco de dados.
            </p>
          </div>
        );

      case 'pol-termos':
        return (
          <div className="space-y-6">
            <h1 className="text-3xl font-extrabold text-gray-900 font-display flex items-center gap-2">
              <Scale className="text-blue-600 shrink-0" size={28} />
              <span>Termos de Uso</span>
            </h1>
            <p className="text-sm text-gray-600 leading-relaxed">
              Estes Termos de Uso regem as regras e limites para navegação e compra no e-commerce oficial da marca Petzora.
            </p>
            <h3 className="font-bold text-gray-900 text-sm">1. Propriedade Intelectual</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Todo o conteúdo gráfico, imagens publicitárias, logotipos e descrições textuais exclusivas deste site pertencem legalmente à Petzora Ltda. É proibida a reprodução ou cópia sem nossa autorização prévia por escrito.
            </p>
            <h3 className="font-bold text-gray-900 text-sm">2. Precisão de Informações</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Garantimos que todas as descrições técnicas, fotos promocionais de produtos e preços indicados em reais refletem fielmente as características e disponibilidades físicas de nosso estoque operacional.
            </p>
          </div>
        );

      case 'faq':
        return (
          <div className="space-y-6">
            <h1 className="text-3xl font-extrabold text-gray-900 font-display">Perguntas Frequentes (FAQ)</h1>
            
            <div className="space-y-4 pt-2">
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <h4 className="font-bold text-sm text-gray-900 flex items-center gap-2">
                  <HelpCircle size={15} className="text-blue-600" />
                  <span>A Petzora vende produtos para gatos?</span>
                </h4>
                <p className="text-xs text-gray-600 pl-6 pt-1 leading-relaxed">
                  Inicialmente focamos no segmento de produtos premium para cães para garantir a máxima qualidade de atendimento e curadoria. No entanto, nossa arquitetura está 100% pronta e em breve adicionaremos produtos incríveis para gatos!
                </p>
              </div>
              
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <h4 className="font-bold text-sm text-gray-900 flex items-center gap-2">
                  <HelpCircle size={15} className="text-blue-600" />
                  <span>Quais as formas de pagamento aceitas?</span>
                </h4>
                <p className="text-xs text-gray-600 pl-6 pt-1 leading-relaxed">
                  Aceitamos pagamentos instantâneos via PIX (com desconto especial adicional), cartões de débito online e cartões de crédito (Visa, Mastercard, Elo, Amex e Hipercard) com parcelamento facilitado em até 12 vezes sem juros.
                </p>
              </div>

              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <h4 className="font-bold text-sm text-gray-900 flex items-center gap-2">
                  <HelpCircle size={15} className="text-blue-600" />
                  <span>Como posso rastrear o meu pedido?</span>
                </h4>
                <p className="text-xs text-gray-600 pl-6 pt-1 leading-relaxed">
                  Assim que sua encomenda for despachada por nossa central logística, você receberá um e-mail com o link de rastreamento direto e o código dos Correios. Você também pode acompanhar o status do envio diretamente no menu "Meus Pedidos" acessando sua conta na loja.
                </p>
              </div>
            </div>
          </div>
        );

      default:
        return <p className="text-sm text-gray-500">Página de diretrizes não encontrada.</p>;
    }
  };

  return (
    <div id="corporate-policy-pages" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      
      {/* Return button */}
      <button 
        onClick={onBack}
        className="inline-flex items-center space-x-2 text-xs font-bold text-gray-600 hover:text-blue-600 transition-colors bg-white px-3 py-1.5 rounded-xl border border-gray-100 shadow-sm mb-6 cursor-pointer"
      >
        <ArrowLeft size={14} />
        <span>Voltar para a loja</span>
      </button>

      {/* Main Container */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-100 shadow-sm">
        {renderContent()}
      </div>

    </div>
  );
}
