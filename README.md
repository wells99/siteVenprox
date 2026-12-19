# Venprox — Site institucional

O Venprox é um sistema para organizar a rotina de pequenos comércios: vendas, estoque, caixa, clientes e valores a receber. Seu aplicativo principal é voltado ao Windows.

Este repositório reúne o site institucional do produto: a apresentação das funcionalidades, a identidade da marca, o contato com o suporte, a solicitação de ativação das lojas e a distribuição dos instaladores. Também abriga as páginas públicas de privacidade e termos de uso.

## Proposta

A experiência foi construída para apresentar o produto com clareza e conduzir o visitante do primeiro contato à ativação da loja. A prévia interativa permite explorar exemplos de vendas, estoque e caixa com dados fictícios.

A identidade visual acompanha o aplicativo. O nome **Venprox** combina o início de *venditio* e *proxima*, inspirado no latim e na ideia de “próxima venda”: uma referência à oportunidade de evoluir a cada atendimento.

## Tecnologia e decisões de implementação

| Camada | Implementação |
| --- | --- |
| Páginas | HTML gerado a partir de módulos e configuração centralizada |
| Estilização | Tailwind CSS compilado, com recursos visuais locais |
| Interações | JavaScript nativo para navegação, abas e efeitos de movimento |
| Distribuição | PHP para seleção dos instaladores e consulta de metadados |
| Métricas | Cloudflare Web Analytics nas páginas públicas |
| Ferramentas locais | Node.js para geração, compilação, prévia e verificações |

A combinação de páginas estáticas com um componente PHP mantém a implantação compatível com hospedagem compartilhada, sem banco de dados ou processo Node.js em produção.

A distribuição foi desenhada para identificar os instaladores por versão e data, calcular sua integridade e separar o cache dos binários do cache das informações sobre a versão atual. Os executáveis são distribuídos pela hospedagem e ficam fora deste repositório.

## Interface e acessibilidade

A interface inclui layout responsivo, navegação por teclado, estados de foco e menus com identificação acessível. Transições e o efeito de profundidade da prévia respeitam a preferência do usuário por movimento reduzido.

Fontes e ícones utilizados pela interface não dependem de carregamento em serviços externos.

## Organização do repositório

- `src/`: páginas, estilos, interações e implementação PHP.
- `scripts/`: geração do site, prévia e verificações.
- `tests/`: testes de fontes, configuração do Git e distribuição.
- `public/`: arquivos preparados para a hospedagem.
- `brand/`: elementos visuais da marca.

## Validação

A compilação e as verificações de sintaxe e referências locais foram executadas. Os testes de distribuição contemplam ordenação de versões, datas, integridade, publicação de arquivos e respostas HTTP.

A execução dos testes PHP em um ambiente compatível ainda está pendente; as verificações estáticas não substituem essa etapa.

## Créditos

Tailwind CSS é utilizado sob licença MIT, preservada em `public/licenses/tailwind.txt`.

O ícone do WhatsApp utiliza o [Simple Icons](https://simpleicons.org/), disponibilizado sob [CC0](https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md).
