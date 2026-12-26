import { Component } from 'react';
import stuck from '../art/stuck.svg';
import { WriteTo } from '../home/Bits';
import { Band, Go, Lead, Page, Press, Title } from '../home/kit';
import { BLUE } from '../home/look';

// Wraps the screens, and the whole app (main.jsx). If something throws while
// it draws, this shows what happened, where to send it and a way on, instead
// of a blank page. onRecover puts the game back on a screen that works.
//
// React error boundaries have to be class components, this is one of the
// few things you literally can't do with hooks. Do not convert to a function.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error: error || new Error('Unknown error') };
  }

  componentDidCatch(error, info) {
    // The component stack says which screen it was.
    console.error('[ErrorBoundary] Screen crashed:', error);
    console.error('[ErrorBoundary] Component stack:', info?.componentStack);
  }

  render() {
    const { error } = this.state, { children, onRecover, recoverLabel = 'Back to Pre-Season' } = this.props;
    if (!error) return children;
    const what = `${error.name || 'Error'}: ${error.message || error}`;
    const reload = () => window.location.reload();
    return (
      <Page>
        <Band look={BLUE} inner="py-6 web:py-0 web:h-[560px] flex flex-col web:flex-row-reverse web:items-center web:justify-between gap-4 web:gap-8">
          <img src={stuck} alt="" className="w-[210px] web:w-[460px] max-web:mx-auto shrink-0" />
          <div className="web:max-w-[630px]"><Title size={76}>Something Went Wrong</Title>
            <Lead>{onRecover ? 'This screen hit an error and stopped. Your career isn\'t lost, but the screen can\'t carry on by itself.' : 'The game hit an error and stopped. Your career is saved, and loading the page again brings it back.'}</Lead></div>
        </Band>
        <Band inner="py-4 web:py-[26px] flex flex-col-reverse web:flex-row web:justify-end gap-2 web:gap-6">
          {onRecover ? <>
            <Press onClick={reload} className="web:w-[220px] web:min-h-[88px]">Reload the Page</Press>
            <Go onClick={() => { this.setState({ error: null }); onRecover(); }} className="web:!w-[480px]">{recoverLabel}</Go>
          </> : <Go onClick={reload} className="web:!w-[480px]">Reload the Page</Go>}
        </Band>
        <Band as="aside" className="bg-pale" style={{ '--ground': 'var(--color-pale)' }} inner="min-h-[104px] py-4 flex items-center justify-between gap-4">
          <p className="min-w-0 text-[16px] web:text-[18px] leading-[1.45] font-semibold">Send me this and I’ll fix it.<span className="block font-medium [overflow-wrap:anywhere]">{what}</span></p>
          <WriteTo about="error" body={what} className="shrink-0 -mr-3 [&_span]:!text-[30px] [&_svg]:!w-[23px] [&_svg]:!h-[23px]" />
        </Band>
      </Page>
    );
  }
}
