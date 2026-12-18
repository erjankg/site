// www.pro-wildrift.com → pro-wildrift.com (301, тот же путь). Один адрес сайта для Google.
export default {
  fetch(request) {
    const url = new URL(request.url);
    url.hostname = 'pro-wildrift.com';
    return Response.redirect(url.toString(), 301);
  },
};
