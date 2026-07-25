import {
  findCommunityPhotosForAdmin,
  setRealPhotoModeration,
} from '../models/savedCustomPizzaModel.js';

const PHOTO_STATUSES = ['approved', 'rejected'];

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

export async function listAdminCommunityPhotos(req, res, next) {
  try {
    res.json({ status: 'success', data: await findCommunityPhotosForAdmin() });
  } catch (err) {
    next(err);
  }
}

export async function moderateCommunityPhoto(req, res, next) {
  try {
    const { status } = req.body;
    if (!PHOTO_STATUSES.includes(status)) throw badRequest('Estado de moderacion invalido');
    const pizza = await setRealPhotoModeration(req.params.id, status);
    if (!pizza) throw notFound('Foto de comunidad no encontrada');
    res.json({ status: 'success', data: pizza });
  } catch (err) {
    next(err);
  }
}
