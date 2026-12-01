import { createContext, useContext, type ReactNode } from 'react';
import { useLocalState } from './hooks';

/** 'all' 또는 아이 id. 탭을 옮겨도 선택이 유지된다. */
const Ctx = createContext<{ child: string; setChild: (c: string) => void }>({ child: 'all', setChild: () => {} });

export function ChildFilterProvider({ children }: { children: ReactNode }) {
  const [child, setChild] = useLocalState('child-filter', 'all');
  return <Ctx.Provider value={{ child, setChild }}>{children}</Ctx.Provider>;
}

export const useChildFilter = () => useContext(Ctx);
