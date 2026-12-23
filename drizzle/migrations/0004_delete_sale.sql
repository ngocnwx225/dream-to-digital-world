-- Permanently delete a sales order entered by mistake (completed or cancelled).
-- Lines go with the order (on delete cascade); stock, average cost and COGS of the
-- affected products are then replayed without it, exactly as cancel_sale does.
CREATE OR REPLACE FUNCTION public.delete_sale(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare v_code text; v_pids uuid[]; pid uuid;
begin
  perform ensure_owner();
  select code into v_code from sales_orders where id = p_id;
  if not found then raise exception 'Đơn bán không tồn tại'; end if;
  select array_agg(distinct product_id) into v_pids from sales_order_items where order_id = p_id;
  delete from sales_orders where id = p_id;
  for pid in select unnest(coalesce(v_pids, '{}'::uuid[])) loop perform recalc_product(pid); end loop;
  perform refresh_sales_totals();
  insert into audit_logs(user_id, action, entity, entity_id, details)
  values (auth.uid(), 'delete', 'sale', p_id, jsonb_build_object('code', v_code));
end $function$;

REVOKE ALL ON FUNCTION public.delete_sale(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_sale(uuid) TO authenticated;
