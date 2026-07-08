-- The application accesses these tables only from trusted server-side code
-- through Prisma. Do not grant direct Data API access to browser roles.
ALTER TABLE public."Cliente" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ProductoMadera" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Venta" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."VentaItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Gasto" ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public."Cliente" FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public."Cliente" FROM authenticated;
REVOKE ALL PRIVILEGES ON TABLE public."ProductoMadera" FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public."ProductoMadera" FROM authenticated;
REVOKE ALL PRIVILEGES ON TABLE public."Venta" FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public."Venta" FROM authenticated;
REVOKE ALL PRIVILEGES ON TABLE public."VentaItem" FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public."VentaItem" FROM authenticated;
REVOKE ALL PRIVILEGES ON TABLE public."Gasto" FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public."Gasto" FROM authenticated;
