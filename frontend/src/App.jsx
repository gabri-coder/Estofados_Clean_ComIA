import { NavLink, Route, Routes } from "react-router-dom";
import Calendario from "./pages/Calendario";
import Clientes from "./pages/Clientes";
import Produtos from "./pages/Produtos";
import Tipos from "./pages/Tipos";
import ServicoDetalhe from "./pages/ServicoDetalhe";
import AnaliseIA from "./pages/AnaliseIA";

export default function App() {
  return (
    <>
      <header className="topo">
        <h1>🧼 Estofados Clean</h1>
        <nav>
          <NavLink to="/" end>Agenda</NavLink>
          <NavLink to="/clientes">Clientes</NavLink>
          <NavLink to="/tipos-estofado">Tipos de estofado</NavLink>
          <NavLink to="/produtos">Produtos</NavLink>
          <NavLink to="/ia">Análise IA</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Calendario />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/tipos-estofado" element={<Tipos />} />
          <Route path="/produtos" element={<Produtos />} />
          <Route path="/servicos/:id" element={<ServicoDetalhe />} />
          <Route path="/ia" element={<AnaliseIA />} />
        </Routes>
      </main>
    </>
  );
}
