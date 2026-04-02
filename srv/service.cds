using { Orders as DBOrders } from '../db/schema';

service OrdersService {

  entity Orders as projection on DBOrders;

  function Welcome() returns String;

}