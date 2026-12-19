export function renderDownload(c, {escape, icon, activationUrl, pageHeader}) {
  return `${pageHeader('SEU PRÓXIMO PASSO', 'O Venprox, no seu Windows.', 'Baixe o instalador e prepare o computador para a rotina da sua loja.')}
  <section class="wrap grid gap-12 py-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20" data-release-endpoint="../downloads/latest.php">
    <div>
      <div class="rounded-2xl border border-line p-7 sm:p-10">
        <div class="flex items-start justify-between">
          <img src="../assets/venprox.svg" width="64" height="64" alt="">
          <span class="rounded-full bg-sky-50 px-3 py-1 text-xs font-medium text-brand-dark">Versão atual</span>
        </div>
        <h2 class="mt-6 text-2xl font-semibold">Venprox para Windows</h2>
        <p class="mt-3 text-sm leading-7 text-muted">Windows de 64 bits · x64</p>
        <p class="mt-3 text-sm leading-7 text-muted" data-release-info hidden>Versão <span data-release-version></span> · <span data-release-size></span><br>Publicado em <span data-release-date></span></p>
        <p class="mt-3 text-sm leading-7 text-muted" role="status" aria-live="polite" data-release-status>A versão mais recente será selecionada ao baixar.</p>
        <a class="button mt-7 w-full sm:w-auto" href="../downloads/get.php" data-release-download>Baixar instalador ${icon('download', 'size-4')}</a>
        <button class="button-light mt-3" type="button" data-release-retry hidden>Tentar novamente</button>
        <noscript><p class="mt-3 text-xs leading-6 text-muted">O botão seleciona o instalador mais recente disponível. Ative o JavaScript para consultar os detalhes da versão nesta página.</p></noscript>
        <p class="mt-5 text-sm leading-7 text-muted">A instalação é o primeiro passo. Para acessar sua loja e começar a vender, <a class="font-semibold text-brand-dark underline underline-offset-4" href="${escape(activationUrl(c))}" target="_blank" rel="noopener noreferrer">solicite a ativação ao suporte</a>.</p>
      </div>
      <details class="faq mt-5">
        <summary>Origem e integridade do instalador</summary>
        <div class="mt-4 text-sm leading-7 text-muted">
          <p>Confira a origem do arquivo e as informações de editor exibidas pelo Windows. Fale com o suporte em caso de dúvida.</p>
          <div data-release-integrity hidden>
            <p class="mt-3">Arquivo: <span class="break-all font-medium" data-release-file></span></p>
            <p class="mt-3">SHA-256 para conferir o arquivo baixado:</p>
            <code class="mt-2 block break-all rounded-lg bg-mist p-4 text-xs" data-release-sha256></code>
          </div>
        </div>
      </details>
    </div>
    <div>
      <p class="eyebrow mb-5 text-brand-dark">DO DOWNLOAD À OPERAÇÃO</p>
      <div class="mb-8 rounded-2xl border border-sky-200 bg-sky-50 p-6">
        <h2 class="text-xl font-semibold tracking-tight">Comece com sua loja ativada.</h2>
        <p class="mt-3 text-sm leading-7 text-muted">Entre em contato com o suporte pelo WhatsApp para solicitar a ativação da sua loja e receber as orientações de acesso ao Venprox.</p>
        <a class="button mt-5" href="${escape(activationUrl(c))}" target="_blank" rel="noopener noreferrer">Solicitar ativação ${icon('message', 'size-4')}</a>
      </div>
      <ol class="space-y-8">
        ${[
          ['1', 'Baixe e confira', 'Use o instalador disponibilizado nesta página e confirme que o computador é Windows de 64 bits.'],
          ['2', 'Prepare a instalação', 'Se já usa o Venprox, finalize a operação e preserve um backup antes de atualizar. Não apague os dados da loja.'],
          ['3', 'Ative a loja e acesse', 'Solicite a ativação ao suporte, caso ainda não tenha feito isso. Use os dados e as orientações recebidas para vincular a loja e entrar com o usuário autorizado.']
        ].map(([n, title, text]) => `<li class="flex gap-4"><span class="grid size-8 shrink-0 place-items-center rounded-full border border-line text-xs font-semibold">${n}</span><div><h3 class="font-semibold">${title}</h3><p class="mt-2 text-sm leading-7 text-muted">${text}</p></div></li>`).join('')}
      </ol>
      <div class="mt-10 border-t border-line pt-7">
        <a class="inline-flex items-center gap-2 text-sm font-semibold text-brand-dark" href="../contato/">Precisa de ajuda para instalar? ${icon('arrow', 'size-4')}</a>
        <p class="mt-5 text-xs leading-6 text-muted">Ao usar o programa, consulte os <a class="underline" href="../termos/">Termos de uso</a> e a <a class="underline" href="../privacidade/">Política de privacidade</a>.</p>
      </div>
    </div>
  </section>`;
}
