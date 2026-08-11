import { getRestaurantSetting, updateRestaurantSetting } from '../models/restaurantSettingModel.js';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

export async function showRestaurantSetting(req, res, next) {
  try {
    res.json({ status: 'success', data: await getRestaurantSetting() });
  } catch (error) { next(error); }
}

export async function saveRestaurantSetting(req, res, next) {
  try {
    const { openingTime, closingTime, whatsappPhone } = req.body;
    if (!TIME_PATTERN.test(openingTime || '')) throw badRequest('La hora de apertura no es valida');
    if (!TIME_PATTERN.test(closingTime || '')) throw badRequest('La hora de cierre no es valida');
    const phone = String(whatsappPhone || '').replace(/\D/g, '');
    if (phone.length < 9 || phone.length > 15) throw badRequest('El numero de WhatsApp no es valido');
    const setting = await updateRestaurantSetting({ openingTime, closingTime, whatsappPhone: phone });
    res.json({ status: 'success', data: setting });
  } catch (error) { next(error); }
}
